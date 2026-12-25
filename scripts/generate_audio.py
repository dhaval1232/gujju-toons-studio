#!/usr/bin/env python3
"""Generate clean, studio-quality Gujarati neural voiceover (voice only, no synthetic BGM)."""

import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
STORY_PATH = ROOT / "stories" / "ambaji.json"
BUILD_DIR = ROOT / "build"


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def generate_tts(text: str, voice: str, out_path: Path) -> None:
    # Native pitch & rate sound most natural and human
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(out_path))


async def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    story = json.loads(STORY_PATH.read_text(encoding="utf-8"))
    voice = story.get("voice", "gu-IN-NiranjanNeural")
    total_dur = float(story["totalDuration"])

    vo_files = []
    for scene in story["scenes"]:
        sid = scene["id"]
        raw_mp3 = BUILD_DIR / f"vo_{sid}.mp3"
        clean_wav = BUILD_DIR / f"vo_{sid}_clean.wav"
        print(f"Generating clean TTS for {sid}: {scene['voiceover']}")
        await generate_tts(scene["voiceover"], voice, raw_mp3)
        dur = ffprobe_duration(raw_mp3)
        slot = scene["end"] - scene["start"]
        print(f"  -> {sid} duration: {dur:.2f}s (slot: {slot:.2f}s)")

        # Clean broadcast EQ & gentle compression (no artificial echo/reverb)
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(raw_mp3),
                "-af", "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=200",
                "-ar", "44100", "-ac", "2", str(clean_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        delay_ms = int((scene["start"] + 0.25) * 1000)
        vo_files.append((clean_wav, delay_ms))

    # Create silent base track of total_dur, then overlay clean voiceovers
    inputs = ["-f", "lavfi", "-i", f"anullsrc=r=44100:cl=stereo:d={total_dur}"]
    filter_parts = []
    mix_labels = ["[0:a]"]

    for idx, (wav_path, delay_ms) in enumerate(vo_files, start=1):
        inputs.extend(["-i", str(wav_path)])
        lbl = f"[v{idx}]"
        filter_parts.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms}{lbl}")
        mix_labels.append(lbl)

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,"
        f"loudnorm=I=-16:TP=-1.5:LRA=11[out]"
    )

    out_mix = BUILD_DIR / "audio_mix.wav"
    cmd = [
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[out]",
        "-t", str(total_dur),
        str(out_mix),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Clean voice-only audio ready: {out_mix}")


if __name__ == "__main__":
    asyncio.run(main())
