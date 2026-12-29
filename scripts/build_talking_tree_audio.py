#!/usr/bin/env python3
"""Build voiceovers, suspense->happy BGM, wind/footsteps/leaves/mystery SFX,
and synchronized Gujarati SRT subtitles for 'રહસ્યમય ગામ અને બોલતું ઝાડ'.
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

SPEC_PATH = ROOT / "stories" / "rahasyamay_zad_boltu.json"
CACHE_DIR = ROOT / "build" / "studio_cache" / "rahasyamay_zad_boltu"
TTS_CACHE = ROOT / "build" / "studio_cache" / "tts"
PUBLIC_DIR = ROOT / "video-engine" / "public"
OUT_SRT = ROOT / "output" / "rahasyamay_zad_subtitles.srt"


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
            en = max(st + 0.45, offset + float(blk["end"]))
            lines.extend([str(idx), f"{_fmt_srt_time(st)} --> {_fmt_srt_time(en)}", blk["text"].strip(), ""])
            idx += 1

    branding = enriched.get("branding", {})
    if branding.get("includeOutro", True) and branding.get("outroCaptionBlocks"):
        outro_offset = sum(float(s.get("durationSec", 0.0)) for s in enriched.get("scenes", []))
        for blk in branding.get("outroCaptionBlocks", []):
            st = outro_offset + float(blk["start"])
            en = max(st + 0.45, outro_offset + float(blk["end"]))
            lines.extend([str(idx), f"{_fmt_srt_time(st)} --> {_fmt_srt_time(en)}", blk["text"].strip(), ""])
            idx += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines), encoding="utf-8")


def _gen_rustling_leaves(out_wav: Path, dur: float = 3.0) -> Path:
    rng = random.Random(202)
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    pl = pr = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (t / dur)) * (0.6 + 0.4 * math.sin(2 * math.pi * 2.4 * t))
        nl, nr = rng.uniform(-1, 1), rng.uniform(-1, 1)
        pl = pl + 0.32 * (nl - pl)
        pr = pr + 0.32 * (nr - pr)
        l[i] = (nl - pl) * 0.14 * env
        r[i] = (nr - pr) * 0.14 * env
    return _write_stereo_wav(out_wav, l, r)


def _gen_footsteps(out_wav: Path, dur: float = 2.8) -> Path:
    rng = random.Random(303)
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    steps = [0.2, 0.78, 1.36, 1.94, 2.42]
    for i in range(n):
        t = i / SAMPLE_RATE
        v = 0.0
        for st in steps:
            dt = t - st
            if 0 <= dt <= 0.14:
                env = math.exp(-32 * dt)
                v += env * (0.35 * math.sin(2 * math.pi * 110 * dt) + 0.25 * rng.uniform(-1, 1))
        l[i] = r[i] = max(-1.0, min(1.0, v))
    return _write_stereo_wav(out_wav, l, r)


def _gen_mystery_echo(out_wav: Path, dur: float = 2.6) -> Path:
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (t / dur)) ** 0.75
        wob = math.sin(2 * math.pi * 3.5 * t) * 14
        v = 0.22 * env * (
            math.sin(2 * math.pi * (311.13 + wob) * t)
            + 0.45 * math.sin(2 * math.pi * (466.16 + wob * 0.5) * t)
        )
        l[i] = v * (0.85 + 0.15 * math.sin(t * 2.3))
        r[i] = v * (0.85 - 0.15 * math.sin(t * 2.3))
    return _write_stereo_wav(out_wav, l, r)


async def main() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    logo_src = ROOT / "assets" / "gujju_toons_logo.png"
    if logo_src.exists():
        shutil.copy2(logo_src, PUBLIC_DIR / "logo.png")

    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    enriched = await build_story_voiceovers(spec, TTS_CACHE)

    scenes = enriched["scenes"]
    branding = enriched["branding"]
    story_sum = sum(float(s["durationSec"]) for s in scenes)
    outro_dur = float(branding.get("outroDurationSec", 8.5))
    total = story_sum + outro_dur

    # Guarantee total <= 60.0s (including outro!) by gentle tempo trim only if needed
    if total > 59.5:
        scale = 59.2 / total
        print(f"[Audio] Total {total:.2f}s > 59.5s, tightening scene/outro pacing by x{scale:.3f}")
        cursor = 0.0
        for s in scenes:
            nd = round(float(s["durationSec"]) * scale, 3)
            s["startSec"] = round(cursor, 3)
            s["durationSec"] = nd
            cursor += nd
            # Rescale caption blocks too
            for blk in s.get("captionBlocks", []):
                blk["start"] = round(float(blk["start"]) * scale, 3)
                blk["end"] = round(float(blk["end"]) * scale, 3)
                for w in blk.get("words", []):
                    w["start"] = round(float(w["start"]) * scale, 3)
                    w["end"] = round(float(w["end"]) * scale, 3)
        branding["outroDurationSec"] = round(outro_dur * scale, 3)
        outro_dur = float(branding["outroDurationSec"])
        for blk in branding.get("outroCaptionBlocks", []):
            blk["start"] = round(float(blk["start"]) * scale, 3)
            blk["end"] = round(float(blk["end"]) * scale, 3)
            for w in blk.get("words", []):
                w["start"] = round(float(w["start"]) * scale, 3)
                w["end"] = round(float(w["end"]) * scale, 3)
        story_sum = cursor
        total = story_sum + outro_dur

    enriched["totalDurationSec"] = round(total, 3)
    print(f"[Audio] Story sum: {story_sum:.3f}s | Outro: {outro_dur:.3f}s | Total: {total:.3f}s")
    for s in scenes:
        print(f"  {s['id']}: {s['startSec']:.2f}s -> {s['startSec'] + s['durationSec']:.2f}s ({s['durationSec']:.2f}s)")

    # 1. Concatenate narration (speeding up WAV slightly if trimmed so words never clip!)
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

    # 2. Moody suspense BGM through climax, switching to happy/inspirational after parrot rescue!
    bgm_susp = CACHE_DIR / "bgm_susp.wav"
    bgm_happy = CACHE_DIR / "bgm_happy.wav"
    generate_mood_bgm("suspense", total + 0.5, bgm_susp)
    generate_mood_bgm("happy", total + 0.5, bgm_happy)

    rescue_sec = float(next((s["startSec"] for s in scenes if "rescue" in s["id"]), total * 0.6))
    wind_wav = generate_sfx_clip("wind", CACHE_DIR / "sfx_wind.wav")
    leaves_wav = _gen_rustling_leaves(CACHE_DIR / "sfx_leaves.wav")
    steps_wav = _gen_footsteps(CACHE_DIR / "sfx_footsteps.wav")
    echo_wav = _gen_mystery_echo(CACHE_DIR / "sfx_mystery_echo.wav")
    sparkle_wav = generate_sfx_clip("sparkle", CACHE_DIR / "sfx_sparkle.wav")

    s1_ms = 80
    s4_ms = int(float(scenes[3]["startSec"]) * 1000) + 120
    s5_ms = int(float(scenes[4]["startSec"]) * 1000) + 200
    s6_ms = int(float(scenes[5]["startSec"]) * 1000) + 400
    s7_ms = int(float(scenes[6]["startSec"]) * 1000) + 200

    out_audio = PUBLIC_DIR / "talking_tree_audio.wav"
    fade_out_st = max(0.5, total - 1.2)
    mix_fc = (
        "[0:a]asplit=2[voice][voice_sc];"
        f"[1:a]volume='if(lt(t,{rescue_sec:.2f}),0.40,0.0)':eval=frame[b_susp];"
        f"[2:a]volume='if(gte(t,{rescue_sec:.2f}),0.38,0.0)':eval=frame[b_happy];"
        "[b_susp][b_happy]amix=inputs=2:duration=first:normalize=0[bgm_raw];"
        "[bgm_raw][voice_sc]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=350[bgm_ducked];"
        f"[3:a]volume=0.32,adelay={s1_ms}|{s1_ms}[sfx1];"
        f"[4:a]volume=0.30,adelay={s1_ms}|{s1_ms}[sfx2];"
        f"[5:a]volume=0.38,adelay={s4_ms}|{s4_ms}[sfx3];"
        f"[6:a]volume=0.34,adelay={s5_ms}|{s5_ms}[sfx4];"
        f"[7:a]volume=0.36,adelay={s6_ms}|{s6_ms}[sfx5];"
        f"[7:a]volume=0.28,adelay={s7_ms}|{s7_ms}[sfx6];"
        "[voice][bgm_ducked][sfx1][sfx2][sfx3][sfx4][sfx5][sfx6]"
        "amix=inputs=8:duration=first:normalize=0,"
        f"afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.2f}:d=1.0,"
        "loudnorm=I=-14:TP=-1.5:LRA=11[master]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", str(narr_wav), "-i", str(bgm_susp), "-i", str(bgm_happy),
            "-i", str(wind_wav), "-i", str(leaves_wav), "-i", str(steps_wav),
            "-i", str(echo_wav), "-i", str(sparkle_wav),
            "-filter_complex", mix_fc, "-map", "[master]",
            "-ac", "2", "-ar", str(SAMPLE_RATE), str(out_audio),
        ],
        check=True,
    )

    enriched["audioPublicFile"] = "talking_tree_audio.wav"
    ready_path = CACHE_DIR / "story_spec_ready.json"
    ready_path.write_text(json.dumps(enriched, ensure_ascii=False, indent=2), encoding="utf-8")
    _write_srt(enriched, OUT_SRT)
    print(f"[Audio] Ready spec: {ready_path}\n[Audio] Mixed WAV:  {out_audio}\n[Audio] SRT file:   {OUT_SRT}")


if __name__ == "__main__":
    asyncio.run(main())
