#!/usr/bin/env python3
"""
Upload a locally rendered MP4 to the `studio-renders` GitHub Release and
schedule it in `config/cloud_queue.json` so:
1. It appears immediately on the Dashboard Home under "Scheduled Queue".
2. It auto-publishes on the next 7:30 AM IST / 6:30 PM IST cron run.
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
QUEUE_PATH = ROOT / "config" / "cloud_queue.json"
IST = ZoneInfo("Asia/Kolkata")


def _next_ist_slot(existing_count: int = 0) -> str:
    """Compute the next available 7:30 AM / 6:30 PM IST slot string."""
    now = dt.datetime.now(IST)
    slots: list[dt.datetime] = []
    for day_offset in range(0, 15):
        d = (now + dt.timedelta(days=day_offset)).date()
        for hour, minute in ((7, 30), (18, 30)):
            candidate = dt.datetime(d.year, d.month, d.day, hour, minute, tzinfo=IST)
            if candidate > now + dt.timedelta(minutes=5):
                slots.append(candidate)
    pick = slots[min(existing_count, len(slots) - 1)]
    return pick.strftime("%Y-%m-%d %I:%M %p IST")


def _safe_asset_name(raw_name: str) -> str:
    stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", Path(raw_name).stem).strip("_")
    if not stem:
        stem = f"story_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}"
    return f"{stem}.mp4"


def main() -> int:
    parser = argparse.ArgumentParser(description="Schedule a locally rendered MP4 for auto-publishing.")
    parser.add_argument("--video", required=True, help="Path to local MP4 file")
    parser.add_argument("--title", required=True, help="Gujarati story title for YouTube & Dashboard")
    parser.add_argument("--category", default="devotional", help="Story category (devotional, moral, vikram_vetal, etc.)")
    parser.add_argument("--topic", default="", help="Short topic/moral for SEO description")
    parser.add_argument("--slot", default="", help="Optional custom slot label (e.g. '2026-12-28 06:30 PM IST')")
    parser.add_argument("--name", default="", help="Optional release asset filename (e.g. story_xyz.mp4)")
    parser.add_argument("--no-push", action="store_true", help="Update queue locally without git commit/push")
    args = parser.parse_args()

    video_path = Path(args.video).expanduser().resolve()
    if not video_path.exists():
        print(f"Error: Video file not found: {video_path}", file=sys.stderr)
        return 1

    asset_name = _safe_asset_name(args.name or f"local_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}")
    upload_copy = video_path
    if video_path.name != asset_name:
        tmp_dir = ROOT / "output" / "_scheduled_tmp"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        upload_copy = tmp_dir / asset_name
        upload_copy.write_bytes(video_path.read_bytes())

    # Ensure `studio-renders` release exists, then upload MP4 asset
    rel_check = subprocess.run(
        ["gh", "release", "view", "studio-renders"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if rel_check.returncode != 0:
        subprocess.run(
            [
                "gh",
                "release",
                "create",
                "studio-renders",
                "--title",
                "Gujju Toons Studio Renders",
                "--notes",
                "Rendered 2D cartoon MP4 assets for scheduled publishing.",
            ],
            cwd=ROOT,
            check=True,
        )

    print(f"Uploading {upload_copy.name} to GitHub Release 'studio-renders'...")
    subprocess.run(
        ["gh", "release", "upload", "studio-renders", str(upload_copy), "--clobber"],
        cwd=ROOT,
        check=True,
    )

    if upload_copy != video_path and upload_copy.exists():
        upload_copy.unlink()

    # Load and update config/cloud_queue.json
    QUEUE_PATH.parent.mkdir(parents=True, exist_ok=True)
    if QUEUE_PATH.exists():
        doc = json.loads(QUEUE_PATH.read_text(encoding="utf-8"))
    else:
        doc = {"items": {}}
    items = doc.setdefault("items", {})

    existing_approved = sum(1 for v in items.values() if v.get("status") == "approved")
    scheduled_for = args.slot.strip() or _next_ist_slot(existing_approved)

    items[asset_name] = {
        "videoName": asset_name,
        "title": args.title.strip(),
        "status": "approved",
        "scheduledFor": scheduled_for,
        "category": args.category.strip(),
        "topic": args.topic.strip(),
        "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
    }

    QUEUE_PATH.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Scheduled '{args.title}' ({asset_name}) -> {scheduled_for}")

    if not args.no_push:
        subprocess.run(["git", "add", "config/cloud_queue.json"], cwd=ROOT, check=True)
        subprocess.run(
            ["git", "commit", "-m", f"queue: schedule {asset_name}"],
            cwd=ROOT,
            check=True,
        )
        subprocess.run(["git", "push", "origin", "main"], cwd=ROOT, check=True)
        print("Pushed config/cloud_queue.json to origin/main.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
