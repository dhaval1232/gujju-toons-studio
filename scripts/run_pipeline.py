#!/usr/bin/env python3
"""End-to-end Gujju Toons automation: read story SEO -> render -> append outro -> publish."""

import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(cmd: list[str]) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Gujju Toons SEO-optimized video publish pipeline.")
    parser.add_argument("--story", type=Path, default=ROOT / "stories/vikram_betal.json", help="Story JSON with SEO block")
    parser.add_argument("--video", type=Path, default=ROOT / "output/vikram_betal_with_outro.mp4")
    parser.add_argument("--render-vikram", action="store_true", help="Re-render Vikram-Betal before publishing")
    parser.add_argument("--youtube", action="store_true", help="Publish to YouTube Shorts")
    parser.add_argument("--instagram", action="store_true", help="Publish to Instagram Reels")
    parser.add_argument("--facebook", action="store_true", help="Publish to Facebook Page Reels")
    parser.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    parser.add_argument("--dry-run", action="store_true", help="Test pipeline without actual upload")
    args = parser.parse_args()

    story = json.loads(args.story.read_text(encoding="utf-8"))
    seo = story.get("seo", {})
    title = seo.get("youtubeTitle", f"{story.get('title', 'Gujju Toons')} | Gujju Toons #Shorts")
    yt_desc = seo.get("youtubeDescription", title)
    ig_cap = seo.get("instagramCaption", title)
    tags = ",".join(seo.get("youtubeTags", ["GujjuToons", "GujaratiStory", "Shorts"]))

    if args.render_vikram:
        run(["python3", str(ROOT / "scripts/generate_vikram_audio.py")])
        run(["node", str(ROOT / "scripts/render_vikram.mjs")])
        run([
            str(ROOT / "scripts/append_outro.sh"),
            str(ROOT / "output/vikram_betal.mp4"),
            str(args.video),
        ])

    if not args.video.exists():
        sys.exit(f"Video file missing: {args.video}")

    pub_cmd = [
        "python3", str(ROOT / "scripts/publish.py"),
        str(args.video),
        "--title", title,
        "--youtube-description", yt_desc,
        "--instagram-caption", ig_cap,
        "--tags", tags,
        "--privacy", args.privacy,
    ]
    if args.youtube:
        pub_cmd.append("--youtube")
    if args.instagram:
        pub_cmd.append("--instagram")
    if args.facebook:
        pub_cmd.append("--facebook")
    if args.dry_run:
        pub_cmd.append("--dry-run")

    run(pub_cmd)


if __name__ == "__main__":
    main()
