#!/usr/bin/env python3
"""Generate Bhagvan Ni Pariksha voiceover using the shared Gujju Toons signature voice."""

import asyncio
import json
import subprocess
from pathlib import Path

from voice_profile import (
    INTER_LINE_PAUSE_SEC,
    LOUDNORM_FILTER,
    SIGNATURE_RATE,
    synthesize_signature_line,
)

ROOT = Path(__file__).resolve().parent.parent
STORY_PATH = ROOT / "stories" / "bhagvan_ni_pariksha.json"
BUILD_DIR = ROOT / "build" / "pariksha"

SPEAKER_TWEAKS = {
    "narrator": (SIGNATURE_RATE, "+0Hz"),
    "krishna": ("+18%", "-2Hz"),
}


def ffprobe_duration(path: Path) -> float:
    return float(
        subprocess.check_output(
            [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(path),
            ],
            text=True,
        ).strip()
    )


async def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    story = json.loads(STORY_PATH.read_text(encoding="utf-8"))

    timeline = []
    cur_t = 0.5
    wav_entries = []

    for i, line in enumerate(story["lines"]):
        clean_wav = BUILD_DIR / f"line_{i:02d}.wav"
        rate, pitch = SPEAKER_TWEAKS.get(line["speaker"], (SIGNATURE_RATE, "+0Hz"))
        print(f"[{i+1}/{len(story['lines'])}] ({line['speaker']}) {line['text']}")
        await synthesize_signature_line(line["text"], clean_wav, rate=rate, pitch=pitch)

        dur = ffprobe_duration(clean_wav)
        start_t = round(cur_t, 3)
        end_t = round(cur_t + dur, 3)
        timeline.append({**line, "index": i, "start": start_t, "end": end_t})
        wav_entries.append((clean_wav, int(start_t * 1000)))
        cur_t = end_t + INTER_LINE_PAUSE_SEC

    total_dur = round(cur_t + 1.0, 2)
    timings_data = {
        "title": story["title"],
        "subtitle": story["subtitle"],
        "width": story["width"],
        "height": story["height"],
        "fps": story["fps"],
        "totalDuration": total_dur,
        "lines": timeline,
    }
    (BUILD_DIR / "pariksha_timings.json").write_text(
        json.dumps(timings_data, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    inputs = ["-f", "lavfi", "-i", f"anullsrc=r=44100:cl=stereo:d={total_dur}"]
    filter_parts = []
    mix_labels = ["[0:a]"]
    for idx, (wpath, delay_ms) in enumerate(wav_entries, start=1):
        inputs.extend(["-i", str(wpath)])
        lbl = f"[v{idx}]"
        filter_parts.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms}{lbl}")
        mix_labels.append(lbl)

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,{LOUDNORM_FILTER}[out]"
    )

    out_wav = BUILD_DIR / "pariksha_audio.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", *inputs,
            "-filter_complex", ";".join(filter_parts),
            "-map", "[out]", "-t", str(total_dur), str(out_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print(f"Done! Duration (before outro): {total_dur}s -> {out_wav}")


if __name__ == "__main__":
    asyncio.run(main())
