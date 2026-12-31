"""Shared chronological queue scheduling, due-time gating, and per-platform status helpers."""

from __future__ import annotations

import datetime as dt
import re
from typing import Any, Iterable
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")
ALL_PLATFORMS = ("youtube", "instagram", "facebook")

_SLOT_12H_RE = re.compile(
    r"^\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)\s*(IST|UTC)?\s*$",
    re.IGNORECASE,
)
_SLOT_24H_RE = re.compile(
    r"^\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(IST|UTC)?\s*$",
    re.IGNORECASE,
)


def parse_scheduled_for(value: str | None) -> dt.datetime | None:
    """Parse a queue `scheduledFor` string into a timezone-aware IST datetime.

    Supports:
    - "2026-12-31 07:30 AM IST" / "2026-12-31 06:30 PM IST" (12-hour)
    - "2026-12-31 18:30 IST" (24-hour)
    - ISO 8601 strings ("2026-12-31T07:30:00+05:30" or "...Z")
    """
    if not value or not isinstance(value, str):
        return None
    raw = value.strip()
    if not raw:
        return None

    m12 = _SLOT_12H_RE.match(raw)
    if m12:
        year, month, day, hour, minute, ampm, tz_label = m12.groups()
        h = int(hour)
        if not (1 <= h <= 12):
            return None
        if ampm.upper() == "AM":
            h = 0 if h == 12 else h
        else:
            h = 12 if h == 12 else h + 12
        tz = dt.timezone.utc if (tz_label or "IST").upper() == "UTC" else IST
        try:
            return dt.datetime(int(year), int(month), int(day), h, int(minute), tzinfo=tz).astimezone(IST)
        except ValueError:
            return None

    m24 = _SLOT_24H_RE.match(raw)
    if m24:
        year, month, day, hour, minute, tz_label = m24.groups()
        tz = dt.timezone.utc if (tz_label or "IST").upper() == "UTC" else IST
        try:
            return dt.datetime(int(year), int(month), int(day), int(hour), int(minute), tzinfo=tz).astimezone(IST)
        except ValueError:
            return None

    try:
        iso_raw = raw[:-1] + "+00:00" if raw.endswith("Z") else raw
        parsed = dt.datetime.fromisoformat(iso_raw)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=IST)
        return parsed.astimezone(IST)
    except ValueError:
        return None


def format_ist_slot(when: dt.datetime) -> str:
    """Format a datetime into the canonical IST queue slot string."""
    return when.astimezone(IST).strftime("%Y-%m-%d %I:%M %p IST")


def sort_key_for_item(item: dict[str, Any]) -> tuple[int, float, str]:
    """Chronological sort key: valid parsed datetime first, then unscheduled by updatedAt."""
    parsed = parse_scheduled_for(item.get("scheduledFor"))
    updated = str(item.get("updatedAt") or "")
    if parsed is not None:
        return (0, parsed.timestamp(), updated)
    return (1, 0.0, updated)


def select_due_items(
    items: dict[str, dict[str, Any]],
    now: dt.datetime | None = None,
    early_grace_minutes: int = 20,
) -> list[dict[str, Any]]:
    """Return `approved` items that are actually due at `now` (IST), sorted chronologically.

    Items with a future `scheduledFor` beyond `early_grace_minutes` are strictly excluded
    so an early cron run can NEVER publish an evening video in the morning.
    Items without a valid `scheduledFor` are excluded from automatic due selection unless
    they have no `scheduledFor` key/value at all (manual dashboard approvals without slot).
    """
    ref = (now or dt.datetime.now(IST)).astimezone(IST)
    cutoff = ref + dt.timedelta(minutes=early_grace_minutes)

    due: list[dict[str, Any]] = []
    for item in items.values():
        if item.get("status") != "approved":
            continue
        raw_slot = item.get("scheduledFor")
        if raw_slot is None or (isinstance(raw_slot, str) and not raw_slot.strip()):
            due.append(item)
            continue
        parsed = parse_scheduled_for(raw_slot)
        if parsed is None:
            # Invalid format: refuse to auto-publish blindly.
            continue
        if parsed <= cutoff:
            due.append(item)

    due.sort(key=sort_key_for_item)
    return due


def next_available_ist_slot(
    items: dict[str, dict[str, Any]],
    now: dt.datetime | None = None,
    hours_minutes: tuple[tuple[int, int], ...] = ((7, 30), (18, 30)),
    days_ahead: int = 30,
    min_lead_minutes: int = 10,
) -> str:
    """Find the earliest future 7:30 AM / 6:30 PM IST slot not already occupied by an approved item."""
    ref = (now or dt.datetime.now(IST)).astimezone(IST)
    occupied: set[tuple[int, int, int, int, int]] = set()
    for item in items.values():
        if item.get("status") != "approved":
            continue
        parsed = parse_scheduled_for(item.get("scheduledFor"))
        if parsed is not None:
            occupied.add((parsed.year, parsed.month, parsed.day, parsed.hour, parsed.minute))

    for day_offset in range(days_ahead):
        d = (ref + dt.timedelta(days=day_offset)).date()
        for hour, minute in hours_minutes:
            candidate = dt.datetime(d.year, d.month, d.day, hour, minute, tzinfo=IST)
            if candidate <= ref + dt.timedelta(minutes=min_lead_minutes):
                continue
            key = (candidate.year, candidate.month, candidate.day, candidate.hour, candidate.minute)
            if key not in occupied:
                return format_ist_slot(candidate)

    raise RuntimeError(f"No free IST slot found in the next {days_ahead} days.")


def find_slot_conflicts(
    items: dict[str, dict[str, Any]],
    candidate_slot: str,
    exclude_video: str | None = None,
) -> list[str]:
    """Return videoNames of other `approved` items already booked at the same timestamp."""
    target = parse_scheduled_for(candidate_slot)
    if target is None:
        return []
    conflicts: list[str] = []
    for name, item in items.items():
        if exclude_video and name == exclude_video:
            continue
        if item.get("status") != "approved":
            continue
        existing = parse_scheduled_for(item.get("scheduledFor"))
        if existing is not None and abs((existing - target).total_seconds()) < 60:
            conflicts.append(name)
    return conflicts


def parse_target_platforms(
    platforms_arg: str | None,
    configured: Iterable[str],
) -> list[str]:
    """Resolve requested platforms against actually configured credentials."""
    configured_list = [p for p in ALL_PLATFORMS if p in set(configured)]
    if not platforms_arg or platforms_arg.strip().lower() == "all":
        return configured_list
    requested = [p.strip().lower() for p in platforms_arg.split(",") if p.strip()]
    return [p for p in requested if p in configured_list]


def compute_overall_status(
    platforms: dict[str, dict[str, Any]],
    required: Iterable[str] = ALL_PLATFORMS,
) -> str:
    """Compute overall item status from per-platform results.

    Returns:
    - "published": every required platform is "published"
    - "partial": at least one required platform is "published", at least one is not
    - "failed": none of the required platforms is "published"
    """
    req = list(required)
    if not req:
        return "failed"
    statuses = [str((platforms.get(p) or {}).get("status") or "pending") for p in req]
    pub_count = sum(1 for s in statuses if s == "published")
    if pub_count == len(req):
        return "published"
    if pub_count > 0:
        return "partial"
    return "failed"


def platforms_needing_publish(
    item: dict[str, Any],
    target_platforms: Iterable[str],
    force: bool = False,
) -> list[str]:
    """Return platforms that have NOT already succeeded (unless force=True)."""
    if force:
        return list(target_platforms)
    pstate = item.get("platforms") or {}
    if not isinstance(pstate, dict):
        return list(target_platforms)
    needed: list[str] = []
    for p in target_platforms:
        st = (pstate.get(p) or {}).get("status")
        if st != "published":
            needed.append(p)
    return needed
