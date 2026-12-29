#!/usr/bin/env python3
"""Build voiceovers, ducked inspirational/suspense BGM, airplane/award SFX,
and synchronized Gujarati SRT subtitles for 'ગુજરાતનો બહાદુર પાઇલટ'.

Reuses existing engine.voice_and_subtitles and engine.audio_mixer without
modifying any existing app code.
"""
from __future__ import annotations

import asyncio
import json
import math
import random
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.audio_mixer import SAMPLE_RATE, _write_stereo_wav, generate_mood_bgm, generate_sfx_clip
from engine.voice_and_subtitles import build_story_voiceovers

SPEC_PATH = ROOT / "stories" / "gujarat_bahadur_pilot.json"
CACHE_DIR = ROOT / "build" / "studio_cache" / "gujarat_bahadur_pilot"
TTS_CACHE = ROOT / "build" / "studio_cache" / "tts"
PUBLIC_DIR = ROOT / "video-engine" / "public"
OUT_SRT = ROOT / "output" / "gujarat_bahadur_pilot_subtitles.srt"


def _fmt_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    hrs = ms // 3_600_000
    ms %= 3_600_000
    mins = ms // 60_000
    ms %= 60_000
    secs = ms // 1000
    ms %= 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def _write_srt(enriched: Dict[str, Any], out_path: Path) -> None:
    lines: List[str] = []
    idx = 1
    for sc in enriched.get("scenes", []):
        offset = float(sc.get("startSec", 0.0))
        for blk in sc.get("captionBlocks", []):
            st = offset + float(blk["start"])
            en = offset + float(blk["end"])
            if en <= st:
                en = st + 0.5
            lines.append(f"{idx}")
            lines.append(f"{_fmt_srt_time(st)} --> {_fmt_srt_time(en)}")
            lines.append(blk["text"].strip())
            lines.append("")
            idx += 1

    branding = enriched.get("branding", {})
    if branding.get("includeOutro", True) and branding.get("outroCaptionBlocks"):
        scenes = enriched.get("scenes", [])
        outro_offset = sum(float(s.get("durationSec", 0.0)) for s in scenes)
        for blk in branding.get("outroCaptionBlocks", []):
            st = outro_offset + float(blk["start"])
            en = outro_offset + float(blk["end"])
            if en <= st:
                en = st + 0.5
            lines.append(f"{idx}")
            lines.append(f"{_fmt_srt_time(st)} --> {_fmt_srt_time(en)}")
            lines.append(blk["text"].strip())
            lines.append("")
            idx += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")


def _gen_airplane_whoosh(out_wav: Path, dur: float = 3.2) -> Path:
    rng = random.Random(101)
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    pl = pr = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / dur
        env = math.sin(math.pi * p) ** 1.15
        alpha = 0.03 + 0.14 * math.sin(math.pi * p)
        pl = pl + alpha * (rng.uniform(-1, 1) - pl)
        pr = pr + alpha * (rng.uniform(-1, 1) - pr)
        turbine = 0.06 * math.sin(2 * math.pi * (140 + 60 * p) * t)
        l[i] = max(-1.0, min(1.0, (pl * 0.7 + turbine) * env))
        r[i] = max(-1.0, min(1.0, (pr * 0.7 + turbine) * env))
    return _write_stereo_wav(out_wav, l, r)


def _gen_alert_pulse(out_wav: Path, dur: float = 2.0) -> Path:
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        # Soft non-jarring suspense chime pulse
        cycle = t % 0.65
        env = math.exp(-5.0 * cycle) * 0.35
        v = env * (math.sin(2 * math.pi * 440 * t) + 0.4 * math.sin(2 * math.pi * 659.25 * t))
        l[i] = r[i] = v
    return _write_stereo_wav(out_wav, l, r)


def _gen_award_fanfare(out_wav: Path, dur: float = 2.8) -> Path:
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    notes = [(0.0, 523.25), (0.22, 659.25), (0.44, 783.99), (0.68, 1046.5)]
    for i in range(n):
        t = i / SAMPLE_RATE
        v = 0.0
        for st, f in notes:
            dt = t - st
            if dt > 0:
                env = math.exp(-1.9 * dt)
                v += 0.22 * env * (math.sin(2 * math.pi * f * dt) + 0.35 * math.sin(2 * math.pi * f * 2 * dt))
        l[i] = v
        r[i] = v * 0.96
    return _write_stereo_wav(out_wav, l, r)


async def main() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    logo_src = ROOT / "assets" / "gujju_toons_logo.png"
    if logo_src.exists():
        shutil.copy2(logo_src, PUBLIC_DIR / "logo.png")

    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    enriched = await build_story_voiceovers(spec, TTS_CACHE)

    # Ensure total duration fits comfortably <= 60.0s (including outro!)
    scenes = enriched["scenes"]
    branding = enriched["branding"]
    story_sum = sum(float(s["durationSec"]) for s in scenes)
    outro_dur = float(branding.get("outroDurationSec", 8.5))
    # Tighten outroDurationSec if audio itself allows staying under 60s
    raw_outro_cap = max(6.5, 59.5 - story_sum)
    if story_sum + outro_dur > 59.8:
        branding["outroDurationSec"] = round(min(outro_dur, raw_outro_cap), 3)
        outro_dur = float(branding["outroDurationSec"])
    enriched["totalDurationSec"] = round(story_sum + outro_dur, 3)

    total_dur = float(enriched["totalDurationSec"])
    print(f"[Audio] Story sum: {story_sum:.3f}s | Outro: {outro_dur:.3f}s | Total: {total_dur:.3f}s")
    for s in scenes:
        print(f"  {s['id']}: {s['startSec']:.2f}s -> {s['startSec'] + s['durationSec']:.2f}s ({s['durationSec']:.2f}s)")

    # 1. Concatenate narration
    inputs: List[str] = []
    fsteps: List[str] = []
    parts: List[str] = []
    idx = 0
    for sc in scenes:
        dur = float(sc["durationSec"])
        inputs.extend(["-i", sc["audioWav"]])
        fsteps.append(f"[{idx}:a]apad=whole_dur={dur:.3f},atrim=0:{dur:.3f}[a{idx}]")
        parts.append(f"[a{idx}]")
        idx += 1

    inputs.extend(["-i", branding["outroAudioWav"]])
    fsteps.append(f"[{idx}:a]apad=whole_dur={outro_dur:.3f},atrim=0:{outro_dur:.3f}[a{idx}]")
    parts.append(f"[a{idx}]")
    idx += 1

    narr_wav = CACHE_DIR / "combined_narration.wav"
    fc = ";".join(fsteps) + f";{''.join(parts)}concat=n={idx}:v=0:a=1[out]"
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *inputs,
         "-filter_complex", fc, "-map", "[out]", "-ac", "2", "-ar", str(SAMPLE_RATE), str(narr_wav)],
        check=True,
    )

    # 2. Generate layered BGM (suspenseful during emergency, inspirational elsewhere) + SFX
    bgm_insp = CACHE_DIR / "bgm_insp.wav"
    bgm_susp = CACHE_DIR / "bgm_susp.wav"
    generate_mood_bgm("inspirational", total_dur + 0.5, bgm_insp)
    generate_mood_bgm("suspense", total_dur + 0.5, bgm_susp)

    s3 = next((s for s in scenes if "emergency" in s["id"]), None)
    s3_st = float(s3["startSec"]) if s3 else 12.0
    s3_en = s3_st + float(s3["durationSec"]) if s3 else 21.0

    whoosh_wav = _gen_airplane_whoosh(CACHE_DIR / "sfx_airplane.wav")
    alert_wav = _gen_alert_pulse(CACHE_DIR / "sfx_alert.wav")
    fanfare_wav = _gen_award_fanfare(CACHE_DIR / "sfx_fanfare.wav")
    sparkle_wav = generate_sfx_clip("sparkle", CACHE_DIR / "sfx_sparkle.wav")

    s1_ms = 50
    s2_ms = int(float(scenes[1]["startSec"]) * 1000) + 100
    s3_ms = int(s3_st * 1000) + 120
    s4_ms = int(float(scenes[3]["startSec"]) * 1000) + 250
    s5_ms = int(float(scenes[4]["startSec"]) * 1000) + 300
    s6_ms = int(float(scenes[5]["startSec"]) * 1000) + 150

    out_audio = PUBLIC_DIR / "brave_pilot_audio.wav"
    fade_out_st = max(0.5, total_dur - 1.2)
    mix_fc = (
        "[0:a]asplit=2[voice][voice_sc];"
        f"[1:a]volume='if(between(t,{s3_st:.2f},{s3_en:.2f}),0.10,0.40)':eval=frame[b_insp];"
        f"[2:a]volume='if(between(t,{s3_st:.2f},{s3_en:.2f}),0.38,0.0)':eval=frame[b_susp];"
        "[b_insp][b_susp]amix=inputs=2:duration=first:normalize=0[bgm_raw];"
        "[bgm_raw][voice_sc]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=350[bgm_ducked];"
        f"[3:a]volume=0.38,adelay={s1_ms}|{s1_ms}[sfx1];"
        f"[3:a]volume=0.28,adelay={s2_ms}|{s2_ms}[sfx2];"
        f"[4:a]volume=0.26,adelay={s3_ms}|{s3_ms}[sfx3];"
        f"[6:a]volume=0.36,adelay={s4_ms}|{s4_ms}[sfx4];"
        f"[5:a]volume=0.40,adelay={s5_ms}|{s5_ms}[sfx5];"
        f"[6:a]volume=0.34,adelay={s6_ms}|{s6_ms}[sfx6];"
        "[voice][bgm_ducked][sfx1][sfx2][sfx3][sfx4][sfx5][sfx6]"
        "amix=inputs=8:duration=first:normalize=0,"
        f"afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.2f}:d=1.0,"
        "loudnorm=I=-14:TP=-1.5:LRA=11[master]"
    )

    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", str(narr_wav),
            "-i", str(bgm_insp),
            "-i", str(bgm_susp),
            "-i", str(whoosh_wav),
            "-i", str(alert_wav),
            "-i", str(fanfare_wav),
            "-i", str(sparkle_wav),
            "-filter_complex", mix_fc,
            "-map", "[master]",
            "-ac", "2",
            "-ar", str(SAMPLE_RATE),
            str(out_audio),
        ],
        check=True,
    )

    enriched["audioPublicFile"] = "brave_pilot_audio.wav"
    ready_path = CACHE_DIR / "story_spec_ready.json"
    ready_path.write_text(json.dumps(enriched, ensure_ascii=False, indent=2), encoding="utf-8")
    _write_srt(enriched, OUT_SRT)

    print(f"[Audio] Ready spec: {ready_path}")
    print(f"[Audio] Mixed WAV:  {out_audio}")
    print(f"[Audio] SRT file:   {OUT_SRT}")


if __name__ == "__main__":
    asyncio.run(main())
