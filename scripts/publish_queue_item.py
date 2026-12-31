#!/usr/bin/env python3
"""Unified, idempotent multi-platform publisher for `config/cloud_queue.json`.

Guarantees:
1. Chronological `scheduledFor` parsing (07:30 AM IST ALWAYS runs before 06:30 PM IST).
2. Strict due-time gating in scheduled mode (never publishes an evening video in the morning).
3. Per-platform state tracking (`youtube`, `instagram`, `facebook`) so already-published
   platforms are NEVER re-uploaded on retry.
4. Passes public `video_url` to BOTH Instagram Reels and Facebook Page Videos (prevents HTTP 413).
5. Marks overall status as `published` ONLY when every configured target platform succeeds;
   otherwise marks `partial` / `failed` and exits non-zero so CI alerts immediately.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.queue_scheduler import (
    ALL_PLATFORMS,
    compute_overall_status,
    parse_scheduled_for,
    parse_target_platforms,
    platforms_needing_publish,
    select_due_items,
)
from engine.seo import build_youtube_metadata
from scripts.publish import (
    FB_CONFIG_PATH,
    IG_CONFIG_PATH,
    YT_SECRET_PATH,
    YT_TOKEN_PATH,
    publish_facebook,
    publish_instagram,
    publish_youtube,
)

QUEUE_PATH = ROOT / "config" / "cloud_queue.json"
DEFAULT_RELEASE_TAG = "studio-renders"


def _configured_platforms() -> list[str]:
    configured: list[str] = []
    if YT_SECRET_PATH.exists() and YT_TOKEN_PATH.exists():
        configured.append("youtube")
    if IG_CONFIG_PATH.exists() or (os.environ.get("IG_USER_ID") and os.environ.get("IG_ACCESS_TOKEN")):
        configured.append("instagram")
    if FB_CONFIG_PATH.exists() or (os.environ.get("FB_PAGE_ID") and os.environ.get("FB_ACCESS_TOKEN")):
        configured.append("facebook")
    return configured


def _load_queue() -> dict[str, Any]:
    if not QUEUE_PATH.exists():
        return {"items": {}}
    return json.loads(QUEUE_PATH.read_text(encoding="utf-8"))


def _save_queue(doc: dict[str, Any]) -> None:
    QUEUE_PATH.parent.mkdir(parents=True, exist_ok=True)
    QUEUE_PATH.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _write_gh_output(key: str, value: str) -> None:
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as f:
            f.write(f"{key}={value}\n")


def _download_release_asset(vname: str, release_tag: str = DEFAULT_RELEASE_TAG) -> Path:
    out_dir = ROOT / "output"
    out_dir.mkdir(parents=True, exist_ok=True)
    mp4 = out_dir / vname
    if mp4.exists() and mp4.stat().st_size > 0:
        return mp4
    subprocess.run(
        ["gh", "release", "download", release_tag, "-p", vname, "-D", str(out_dir), "--clobber"],
        cwd=ROOT,
        check=True,
    )
    return mp4


def _platform_url(platform: str, media_id: str) -> str:
    if platform == "youtube":
        return f"https://youtube.com/shorts/{media_id}"
    if platform == "facebook":
        return f"https://www.facebook.com/reel/{media_id}/"
    return ""


def _record_success(pstate: dict[str, Any], platform: str, media_id: str) -> None:
    prev = pstate.get(platform) or {}
    now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
    entry: dict[str, Any] = {
        "status": "published",
        "id": str(media_id),
        "publishedAt": now_iso,
        "attempts": int(prev.get("attempts", 0)) + 1,
    }
    url = _platform_url(platform, media_id)
    if url:
        entry["url"] = url
    pstate[platform] = entry


def _record_failure(pstate: dict[str, Any], platform: str, exc: Exception) -> None:
    prev = pstate.get(platform) or {}
    now_iso = dt.datetime.now(dt.timezone.utc).isoformat()
    pstate[platform] = {
        "status": "failed",
        "error": str(exc)[:600],
        "attempts": int(prev.get("attempts", 0)) + 1,
        "lastAttemptAt": now_iso,
    }


def _select_item(
    items: dict[str, dict[str, Any]],
    video_name: str,
    title_override: str,
    mode: str,
    early_grace_minutes: int,
) -> tuple[str | None, dict[str, Any] | None]:
    if video_name:
        existing = items.get(video_name)
        if existing is None:
            existing = {
                "videoName": video_name,
                "title": title_override or Path(video_name).stem,
                "status": "approved",
                "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
            }
            items[video_name] = existing
        elif title_override:
            existing["title"] = title_override
        return video_name, existing

    if mode == "scheduled":
        due = select_due_items(items, early_grace_minutes=early_grace_minutes)
        if not due:
            # Also log upcoming approved items for clear CI visibility.
            upcoming = [
                (v.get("videoName"), v.get("scheduledFor"))
                for v in items.values()
                if v.get("status") == "approved"
            ]
            print(f"[Queue] No approved video is due right now (early grace={early_grace_minutes}m). Upcoming: {upcoming}")
            return None, None
        picked = due[0]
        return picked["videoName"], picked

    # mode == "force": earliest approved item chronologically
    approved = [v for v in items.values() if v.get("status") == "approved"]
    if not approved:
        print("[Queue] No approved video in queue.")
        return None, None
    approved.sort(
        key=lambda v: (
            0 if parse_scheduled_for(v.get("scheduledFor")) else 1,
            (parse_scheduled_for(v.get("scheduledFor")).timestamp() if parse_scheduled_for(v.get("scheduledFor")) else 0.0),
            str(v.get("updatedAt") or ""),
        )
    )
    picked = approved[0]
    return picked["videoName"], picked


def main() -> int:
    parser = argparse.ArgumentParser(description="Publish a scheduled/targeted video with per-platform idempotency.")
    parser.add_argument("--mode", choices=["scheduled", "force"], default="scheduled")
    parser.add_argument("--video-name", default="", help="Specific MP4 filename in studio-renders release")
    parser.add_argument("--title", default="", help="Optional title override")
    parser.add_argument("--platforms", default="all", help="Comma-separated platforms or 'all'")
    parser.add_argument("--force-platforms", action="store_true", help="Re-upload even if a platform is already published")
    parser.add_argument("--early-grace-minutes", type=int, default=20)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY", "dhaval1232/gujju-toons-studio"))
    parser.add_argument("--release-tag", default=DEFAULT_RELEASE_TAG)
    args = parser.parse_args()

    doc = _load_queue()
    items: dict[str, dict[str, Any]] = doc.setdefault("items", {})

    vname, item = _select_item(items, args.video_name.strip(), args.title.strip(), args.mode, args.early_grace_minutes)
    if not vname or item is None:
        _write_gh_output("updated", "false")
        return 0

    configured = _configured_platforms()
    if not configured:
        print("[ERROR] No platform credentials configured (YouTube/Instagram/Facebook).", file=sys.stderr)
        _write_gh_output("updated", "false")
        return 1

    target_platforms = parse_target_platforms(args.platforms, configured)
    if not target_platforms:
        print(f"[ERROR] Requested platforms={args.platforms!r} do not match configured={configured}", file=sys.stderr)
        _write_gh_output("updated", "false")
        return 1

    to_publish = platforms_needing_publish(item, target_platforms, force=args.force_platforms)
    if not to_publish:
        print(f"[Queue] {vname} is already published on all requested platforms: {target_platforms}")
        _write_gh_output("updated", "false")
        return 0

    raw_title = (item.get("title") or Path(vname).stem).strip()
    topic = (item.get("topic") or "").strip()
    category = (item.get("category") or "devotional").strip()
    scheduled_for = item.get("scheduledFor")
    print(f"[Queue] Selected: {vname} | scheduledFor={scheduled_for!r} | targets={to_publish} | configured={configured}")

    mp4 = Path("output") / vname
    if not args.dry_run:
        mp4 = _download_release_asset(vname, args.release_tag)
        print(f"[Queue] Downloaded {mp4.name} ({mp4.stat().st_size / (1024 * 1024):.1f} MB)")

    yt_title, desc, tags = build_youtube_metadata(raw_title, topic=topic, category=category)
    social_caption = f"{yt_title}\n\n{desc[:1500]}".strip()
    public_video_url = f"https://github.com/{args.repo}/releases/download/{args.release_tag}/{quote(vname)}"

    pstate: dict[str, Any] = item.setdefault("platforms", {})
    failures: list[str] = []

    for platform in to_publish:
        try:
            if platform == "youtube":
                media_id = publish_youtube(mp4, yt_title, desc, tags, dry_run=args.dry_run)
            elif platform == "instagram":
                media_id = publish_instagram(mp4, social_caption, dry_run=args.dry_run, video_url=public_video_url)
            elif platform == "facebook":
                media_id = publish_facebook(mp4, social_caption, dry_run=args.dry_run, video_url=public_video_url)
            else:
                continue
            _record_success(pstate, platform, media_id)
        except Exception as exc:
            print(f"[{platform.title()}][ERROR] Publish failed: {exc}", file=sys.stderr)
            _record_failure(pstate, platform, exc)
            failures.append(f"{platform}: {exc}")

    # Compute overall status across all configured platforms (or all 3 if dry-run check).
    eval_platforms = configured if args.platforms.strip().lower() == "all" else sorted(set(configured) | set(pstate.keys()), key=lambda p: ALL_PLATFORMS.index(p) if p in ALL_PLATFORMS else 99)
    item["status"] = compute_overall_status(pstate, required=eval_platforms)
    item["updatedAt"] = dt.datetime.now(dt.timezone.utc).isoformat()
    item["videoName"] = vname
    item["title"] = raw_title
    # Preserve existing metadata fields (never clobber scheduledFor/category/topic).
    items[vname] = item

    if not args.dry_run:
        _save_queue(doc)
        _write_gh_output("updated", "true")
        _write_gh_output("video_name", vname)
        _write_gh_output("overall_status", item["status"])
    else:
        _write_gh_output("updated", "false")
        print(f"[DRY-RUN] Would set {vname} status={item['status']} platforms={json.dumps(pstate, ensure_ascii=False)}")

    if failures:
        print(f"[Queue][PARTIAL/FAILED] {vname} status={item['status']} failures={failures}", file=sys.stderr)
        return 1

    print(f"[Queue][SUCCESS] {vname} status={item['status']} on all configured platforms: {configured}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
