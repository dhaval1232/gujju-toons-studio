#!/usr/bin/env python3
"""Generate Vikram & Betal voiceover using the shared Gujju Toons signature voice."""

import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts
from voice_profile import (
    INTER_LINE_PAUSE_SEC,
    LOUDNORM_FILTER,
    SIGNATURE_RATE,
    SIGNATURE_VOICE,
    synthesize_signature_line,
)

ROOT = Path(__file__).resolve().parent.parent
STORY_PATH = ROOT / "stories" / "vikram_betal.json"
BUILD_DIR = ROOT / "build" / "vikram"

# Keep the exact same signature voice across all characters,
# with only ultra-subtle rate/pitch variation so it stays natural.
SPEAKER_TWEAKS = {
    "narrator": (SIGNATURE_RATE, "+0Hz"),
    "vikram": ("+20%", "-1Hz"),
    "betal": ("+26%", "+2Hz"),
    "ajay": ("+24%", "+1Hz"),
    "vijay": ("+22%", "+0Hz"),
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


async def gen_betal_laugh(out_wav: Path) -> None:
    """Fast mischievous Betal laugh with eerie echo."""
    raw = out_wav.with_suffix(".mp3")
    comm = edge_tts.Communicate("હા હા હા હા હા!", SIGNATURE_VOICE, rate="+38%", pitch="+8Hz")
    await comm.save(str(raw))
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(raw),
            "-af", (
                "silenceremove=start_periods=1:start_threshold=-40dB,"
                "highpass=f=120,lowpass=f=11000,"
                "aecho=0.85:0.75:110|220:0.45|0.22,"
                "acompressor=threshold=-20dB:ratio=2.8:attack=8:release=120"
            ),
            "-ar", "44100", "-ac", "2", str(out_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


async def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    story = json.loads(STORY_PATH.read_text(encoding="utf-8"))

    laugh_wav = BUILD_DIR / "betal_laugh.wav"
    if any(l.get("laughPrefix") for l in story["lines"]):
        await gen_betal_laugh(laugh_wav)

    timeline = []
    cur_t = 0.55
    wav_entries = []

    for i, line in enumerate(story["lines"]):
        clean_wav = BUILD_DIR / f"line_{i:02d}.wav"
        speech_wav = BUILD_DIR / f"line_{i:02d}_speech.wav"
        spoken_text = line.get("ttsText", line["text"])
        rate, pitch = SPEAKER_TWEAKS.get(line["speaker"], (SIGNATURE_RATE, "+0Hz"))
        print(f"[{i+1}/{len(story['lines'])}] ({line['speaker']}) {spoken_text}")

        await synthesize_signature_line(spoken_text, speech_wav, rate=rate, pitch=pitch)

        if line.get("laughPrefix"):
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", str(laugh_wav), "-i", str(speech_wav),
                    "-filter_complex", "[0:a][1:a]concat=n=2:v=0:a=1[out]",
                    "-map", "[out]", "-ar", "44100", "-ac", "2", str(clean_wav),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            speech_wav.replace(clean_wav)

        dur = ffprobe_duration(clean_wav)
        start_t = round(cur_t, 3)
        end_t = round(cur_t + dur, 3)
        timeline.append({**line, "index": i, "start": start_t, "end": end_t})
        wav_entries.append((clean_wav, int(start_t * 1000)))
        cur_t = end_t + INTER_LINE_PAUSE_SEC

    total_dur = round(cur_t + 2.0, 2)
    timings_data = {
        "title": story["title"],
        "subtitle": story["subtitle"],
        "width": story["width"],
        "height": story["height"],
        "fps": story["fps"],
        "totalDuration": total_dur,
        "endingTitle": story["endingTitle"],
        "endingMoral": story["endingMoral"],
        "endingCta": story["endingCta"],
        "lines": timeline,
    }
    (BUILD_DIR / "vikram_timings.json").write_text(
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

    out_wav = BUILD_DIR / "vikram_audio.wav"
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
    print(f"Done! Total duration: {total_dur}s -> {out_wav}")


if __name__ == "__main__":
    asyncio.run(main())
