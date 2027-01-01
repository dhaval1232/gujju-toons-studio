"""End-to-End Gujju Toons Studio Pipeline Runner.

Generates screenplay JSON -> Gujarati Edge TTS + word-level subtitles ->
mood BGM + SFX ducked audio mix -> Remotion 2D cartoon MP4 render.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import shutil
import subprocess
from pathlib import Path
from typing import Optional

from engine.audio_mixer import mix_story_audio
from engine.story_generator import generate_story_spec, save_story_spec
from engine.voice_and_subtitles import build_story_voiceovers, list_gujarati_voices

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / "build" / "studio_cache"
VIDEO_ENGINE_DIR = ROOT / "video-engine"
PUBLIC_DIR = VIDEO_ENGINE_DIR / "public"
ASSETS_LOGO = ROOT / "assets" / "gujju_toons_logo.png"


async def run_pipeline(
    *,
    spec_path: Optional[Path] = None,
    title: str = "પ્રભુની કૃપા",
    topic: str = "",
    script: str = "",
    category: str = "devotional",
    duration: int = 60,
    aspect_ratio: str = "9:16",
    voice_id: str = "gu-IN-NiranjanNeural",
    rate: str = "+28%",
    out_mp4: Optional[Path] = None,
    audio_only: bool = False,
    scene_id: Optional[str] = None,
    include_outro: bool = True,
) -> Path:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    if ASSETS_LOGO.exists():
        shutil.copy2(ASSETS_LOGO, PUBLIC_DIR / "logo.png")

    if spec_path and spec_path.exists():
        spec = json.loads(spec_path.read_text(encoding="utf-8"))
    else:
        spec = generate_story_spec(
            title=title,
            topic=topic,
            script=script,
            category=category,
            target_duration_sec=duration,
            aspect_ratio=aspect_ratio,
            voice_id=voice_id,
            voice_speed=rate,
            include_outro=include_outro,
        )

    story_id = spec["id"]
    work_dir = CACHE_DIR / story_id
    work_dir.mkdir(parents=True, exist_ok=True)

    enriched_spec = await build_story_voiceovers(spec, CACHE_DIR / "tts")

    audio_out = PUBLIC_DIR / "story_audio.wav"
    mix_story_audio(enriched_spec, work_dir, audio_out)
    enriched_spec["audioPublicFile"] = "story_audio.wav"

    ready_spec_path = work_dir / "story_spec_ready.json"
    save_story_spec(enriched_spec, ready_spec_path)

    if audio_only:
        return ready_spec_path

    final_out = (out_mp4 or (ROOT / "output" / f"{story_id}.mp4")).resolve()
    final_out.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        "node",
        str(VIDEO_ENGINE_DIR / "scripts" / "render.mjs"),
        "--spec",
        str(ready_spec_path),
        "--out",
        str(final_out),
    ]
    if scene_id:
        cmd.extend(["--scene", scene_id])

    subprocess.run(cmd, cwd=str(VIDEO_ENGINE_DIR), check=True)
    return final_out


def main() -> None:
    parser = argparse.ArgumentParser(description="Gujju Toons 2D Studio Pipeline")
    parser.add_argument("--list-voices", action="store_true", help="List available Gujarati TTS voices")
    parser.add_argument("--spec", type=Path, help="Existing StorySpec JSON path")
    parser.add_argument("--title", default="પ્રભુની કૃપા", help="Story title")
    parser.add_argument("--topic", default="", help="Story topic")
    parser.add_argument("--script", default="", help="Full Gujarati script text")
    parser.add_argument("--script-file", type=Path, help="Path to UTF-8 Gujarati script file")
    parser.add_argument("--category", default="devotional", help="Story category")
    parser.add_argument("--duration", type=int, default=60, help="Target duration in seconds")
    parser.add_argument("--aspect-ratio", default="9:16", choices=["9:16", "16:9", "1:1"])
    parser.add_argument("--voice", default="gu-IN-NiranjanNeural")
    parser.add_argument("--speed", default="+28%")
    parser.add_argument("--out", type=Path, help="Output MP4 path")
    parser.add_argument("--audio-only", action="store_true", help="Only generate story JSON + audio mix")
    parser.add_argument("--scene-id", default=None, help="Render only a single scene ID")
    parser.add_argument("--no-outro", action="store_true", help="Skip Gujju Toons outro")

    args = parser.parse_args()

    if args.list_voices:
        voices = asyncio.run(list_gujarati_voices())
        print(json.dumps(voices, ensure_ascii=False, indent=2))
        return

    script_text = args.script
    if args.script_file and args.script_file.exists():
        script_text = args.script_file.read_text(encoding="utf-8")

    result = asyncio.run(
        run_pipeline(
            spec_path=args.spec,
            title=args.title,
            topic=args.topic,
            script=script_text,
            category=args.category,
            duration=args.duration,
            aspect_ratio=args.aspect_ratio,
            voice_id=args.voice,
            rate=args.speed,
            out_mp4=args.out,
            audio_only=args.audio_only,
            scene_id=args.scene_id,
            include_outro=not args.no_outro,
        )
    )
    print(f"DONE: {result}")


if __name__ == "__main__":
    main()
