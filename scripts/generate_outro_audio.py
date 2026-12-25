#!/usr/bin/env python3
"""Generate Gujju Toons outro voiceover using the shared signature voice profile."""

import asyncio
import json
import subprocess
from pathlib import Path

from voice_profile import LOUDNORM_FILTER, synthesize_signature_line

ROOT = Path(__file__).resolve().parent.parent
BUILD_DIR = ROOT / "build" / "outro"

OUTRO_TEXT = (
    "તમને આ વાર્તા ગમી? તો લાઈક કરો અને તમારા મિત્રો સાથે શેર કરો. "
    "આવી અવનવી, રસપ્રદ અને મનોરંજક વાર્તાઓ જોવા માટે આજે જ ફોલો કરો, "
    "તમારા પોતાના ગુજ્જુ ટૂન્સ ને!"
)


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
    voice_wav = BUILD_DIR / "outro_voice_clean.wav"
    out_wav = BUILD_DIR / "outro_audio.wav"

    await synthesize_signature_line(OUTRO_TEXT, voice_wav)
    dur_raw = ffprobe_duration(voice_wav)
    total_dur = round(max(9.0, dur_raw + 0.9), 2)

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"anullsrc=r=44100:cl=stereo:d={total_dur}",
            "-i", str(voice_wav),
            "-filter_complex", (
                "[1:a]adelay=200|200[v];"
                f"[0:a][v]amix=inputs=2:duration=first:normalize=0,{LOUDNORM_FILTER}[out]"
            ),
            "-map", "[out]", "-t", str(total_dur),
            "-ar", "44100", "-ac", "2", str(out_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    timings = {"totalDuration": total_dur, "fps": 30, "width": 1080, "height": 1920}
    (BUILD_DIR / "outro_timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")
    print(f"Outro audio ready ({total_dur}s): {out_wav}")


if __name__ == "__main__":
    asyncio.run(main())
