#!/usr/bin/env python3
"""
Upload a locally rendered MP4 to the `studio-renders` GitHub Release and
schedule it in `config/cloud_queue.json` so:
1. It appears immediately on the Dashboard Home under "Scheduled Queue".
2. It auto-publishes via Vercel's Asia/Kolkata schedule (7:30 AM / 6:30 PM IST).
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.queue_scheduler import (
    find_slot_conflicts,
    format_ist_slot,
    next_available_ist_slot,
    parse_scheduled_for,
)

QUEUE_PATH = ROOT / "config" / "cloud_queue.json"
MAX_RECOMMENDED_MB = 90.0


def _safe_asset_name(raw_name: str) -> str:
    stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", Path(raw_name).stem).strip("_")
    if not stem:
        stem = f"story_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}"
    return f"{stem}.mp4"


def _probe_video(video_path: Path) -> None:
    size_mb = video_path.stat().st_size / (1024 * 1024)
    print(f"Checking MP4: {video_path.name} ({size_mb:.1f} MB)")
    if size_mb > MAX_RECOMMENDED_MB:
        print(
            f"[WARN] Video is {size_mb:.1f} MB (> {MAX_RECOMMENDED_MB:.0f} MB). "
            "Facebook multipart fallback is disabled above 95 MB; re-encoding with -maxrate 10M is recommended."
        )
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,channels",
            "-of",
            "json",
            str(video_path),
        ],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        print(f"[WARN] ffprobe unavailable/failed: {res.stderr.strip()}")
        return
    info = json.loads(res.stdout or "{}")
    dur = float((info.get("format") or {}).get("duration") or 0)
    streams = info.get("streams") or []
    vstream = next((s for s in streams if s.get("codec_type") == "video"), None)
    astream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not vstream:
        raise RuntimeError("MP4 has no video stream!")
    if not astream:
        raise RuntimeError("MP4 has no audio stream!")
    w, h = vstream.get("width"), vstream.get("height")
    pix = vstream.get("pix_fmt")
    if (w, h) != (1080, 1920):
        print(f"[WARN] Resolution is {w}x{h} (expected 1080x1920).")
    if pix != "yuv420p":
        print(f"[WARN] Pixel format is {pix} (expected yuv420p for best Meta/YouTube compatibility).")
    if dur > 60.5:
        print(f"[WARN] Duration is {dur:.2f}s (> 60s Shorts/Reels limit).")
    else:
        print(f"Verified streams: {w}x{h}, {pix}, {dur:.2f}s, audio={astream.get('codec_name')}/{astream.get('channels')}ch")


def _push_queue_safely(asset_name: str) -> None:
    subprocess.run(["git", "add", "config/cloud_queue.json"], cwd=ROOT, check=True)
    diff = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=ROOT)
    if diff.returncode == 0:
        print("No queue diff to commit.")
        return
    subprocess.run(
        ["git", "commit", "-m", f"queue: schedule {asset_name}"],
        cwd=ROOT,
        check=True,
    )
    for attempt in range(1, 4):
        subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], cwd=ROOT, check=True)
        push = subprocess.run(["git", "push", "origin", "main"], cwd=ROOT)
        if push.returncode == 0:
            print("Pushed config/cloud_queue.json to origin/main.")
            return
        print(f"[WARN] git push failed (attempt {attempt}/3), retrying...")
    raise RuntimeError("Failed to push config/cloud_queue.json after 3 attempts.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Schedule a locally rendered MP4 for auto-publishing.")
    parser.add_argument("--video", required=True, help="Path to local MP4 file")
    parser.add_argument("--title", required=True, help="Gujarati story title for YouTube & Dashboard")
    parser.add_argument("--category", default="devotional", help="Story category (devotional, moral, vikram_vetal, etc.)")
    parser.add_argument("--topic", default="", help="Short topic/moral for SEO description")
    parser.add_argument("--slot", default="", help="Optional custom slot label (e.g. '2026-12-31 07:30 AM IST')")
    parser.add_argument("--name", default="", help="Optional release asset filename (e.g. story_xyz.mp4)")
    parser.add_argument("--force-slot", action="store_true", help="Allow reusing a slot already booked by another approved video")
    parser.add_argument("--no-push", action="store_true", help="Update queue locally without git commit/push")
    args = parser.parse_args()

    video_path = Path(args.video).expanduser().resolve()
    if not video_path.exists():
        print(f"Error: Video file not found: {video_path}", file=sys.stderr)
        return 1

    _probe_video(video_path)

    # Sync latest queue from origin/main first when pushing, so slot conflict checks see real state.
    doc: dict | None = None
    if not args.no_push:
        fetch = subprocess.run(["git", "fetch", "origin", "main"], cwd=ROOT, check=False)
        if fetch.returncode == 0:
            remote_q = subprocess.run(
                ["git", "show", "origin/main:config/cloud_queue.json"],
                cwd=ROOT,
                capture_output=True,
                text=True,
            )
            if remote_q.returncode == 0 and remote_q.stdout.strip():
                doc = json.loads(remote_q.stdout)

    QUEUE_PATH.parent.mkdir(parents=True, exist_ok=True)
    if doc is None:
        if QUEUE_PATH.exists():
            doc = json.loads(QUEUE_PATH.read_text(encoding="utf-8"))
        else:
            doc = {"items": {}}
    items = doc.setdefault("items", {})

    asset_name = _safe_asset_name(args.name or f"local_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}")

    if args.slot.strip():
        parsed = parse_scheduled_for(args.slot.strip())
        if parsed is None:
            print(
                f"Error: Invalid --slot format {args.slot!r}. Use e.g. '2026-12-31 07:30 AM IST'.",
                file=sys.stderr,
            )
            return 1
        scheduled_for = format_ist_slot(parsed)
    else:
        scheduled_for = next_available_ist_slot(items)

    conflicts = find_slot_conflicts(items, scheduled_for, exclude_video=asset_name)
    if conflicts and not args.force_slot:
        print(
            f"Error: Slot '{scheduled_for}' is already booked by {conflicts}. "
            "Pick another slot or pass --force-slot.",
            file=sys.stderr,
        )
        return 1

    upload_copy = video_path
    if video_path.name != asset_name:
        tmp_dir = ROOT / "output" / "_scheduled_tmp"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        upload_copy = tmp_dir / asset_name
        upload_copy.write_bytes(video_path.read_bytes())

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
        _push_queue_safely(asset_name)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
