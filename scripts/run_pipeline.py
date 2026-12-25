#!/usr/bin/env python3
"""End-to-end Gujju Toons automation: render -> append outro -> publish to YouTube & Instagram."""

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
    parser = argparse.ArgumentParser(description="Run full Gujju Toons video + publish pipeline.")
    parser.add_argument("--video", type=Path, default=ROOT / "output/vikram_betal_with_outro.mp4")
    parser.add_argument("--title", default="વિક્રમ અને વેતાળ: સાચો મિત્ર કોણ? | Gujju Toons")
    parser.add_argument(
        "--caption",
        default=(
            "વિક્રમ અને વેતાળ: સાચો મિત્ર કોણ? 👑👻\n"
            "વાર્તાનો બોધ: સાચા મિત્રની ઓળખ મુશ્કેલીના સમયમાં થાય છે.\n\n"
            "દરરોજ નવી ગુજરાતી વાર્તાઓ માટે Follow કરો @GujjuToons! ❤️\n"
            "#GujjuToons #VikramBetal #GujaratiStory #GujaratiReels #Shorts #MoralStory"
        ),
    )
    parser.add_argument("--render-vikram", action="store_true", help="Re-render Vikram-Betal before publishing")
    parser.add_argument("--youtube", action="store_true", help="Publish to YouTube Shorts")
    parser.add_argument("--instagram", action="store_true", help="Publish to Instagram Reels")
    parser.add_argument("--dry-run", action="store_true", help="Test pipeline without actual upload")
    args = parser.parse_args()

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
        "--title", args.title,
        "--caption", args.caption,
    ]
    if args.youtube:
        pub_cmd.append("--youtube")
    if args.instagram:
        pub_cmd.append("--instagram")
    if args.dry_run:
        pub_cmd.append("--dry-run")

    run(pub_cmd)


if __name__ == "__main__":
    main()
