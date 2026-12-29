"""Procedural Mood Background Music, SFX & Voice-Ducked Audio Mixer.

Generates warm, royalty-free devotional/emotional/suspense/happy BGM and
ambient SFX using pure Python PCM synthesis + FFmpeg mastering, then mixes
with narration using automatic sidechain ducking.
"""

from __future__ import annotations

import math
import random
import struct
import subprocess
import wave
from pathlib import Path
from typing import Any, Dict, List

SAMPLE_RATE = 44100


def _write_stereo_wav(path: Path, left: List[float], right: List[float]) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        buf = bytearray()
        for l_val, r_val in zip(left, right):
            li = max(-32767, min(32767, int(l_val * 32767)))
            ri = max(-32767, min(32767, int(r_val * 32767)))
            buf.extend(struct.pack("<hh", li, ri))
        wf.writeframes(bytes(buf))
    return path


def generate_mood_bgm(mood: str, duration_sec: float, out_wav: Path) -> Path:
    """Synthesize warm, pleasant, loop-free mood BGM (tanpura/flute/pad)."""
    n_samples = int(duration_sec * SAMPLE_RATE)
    left = [0.0] * n_samples
    right = [0.0] * n_samples

    scales: Dict[str, List[float]] = {
        "devotional": [261.63, 293.66, 329.63, 392.00, 440.00, 523.25],  # Bhupali / peaceful pentatonic
        "emotional": [246.94, 293.66, 329.63, 369.99, 440.00, 493.88],
        "suspense": [196.00, 207.65, 246.94, 293.66, 311.13],
        "historical": [220.00, 246.94, 293.66, 329.63, 392.00, 440.00],
        "happy": [261.63, 293.66, 329.63, 392.00, 440.00, 523.25],
        "inspirational": [261.63, 329.63, 392.00, 440.00, 523.25, 587.33],
    }
    notes = scales.get(mood, scales["devotional"])
    drone_freq = notes[0] / 2.0
    fifth_freq = drone_freq * 1.5
    note_dur = 1.6 if mood in ("devotional", "emotional", "suspense") else 0.9

    for i in range(n_samples):
        t = i / SAMPLE_RATE
        # Soft tanpura/pad drone
        drone = (
            0.28 * math.sin(2 * math.pi * drone_freq * t)
            + 0.14 * math.sin(2 * math.pi * fifth_freq * t)
            + 0.06 * math.sin(2 * math.pi * drone_freq * 2.0 * t)
        )
        # Gentle melodic bansuri/bell phrase
        note_idx = int(t / note_dur) % len(notes)
        local_t = t % note_dur
        env = math.sin(math.pi * min(1.0, local_t / note_dur)) ** 1.6
        melody_f = notes[(note_idx * 2 + (note_idx // 3)) % len(notes)]
        melody = 0.22 * env * (
            math.sin(2 * math.pi * melody_f * t) + 0.25 * math.sin(4 * math.pi * melody_f * t)
        )

        # Fade in/out
        master_env = 1.0
        if t < 1.0:
            master_env = t
        elif t > duration_sec - 1.5:
            master_env = max(0.0, (duration_sec - t) / 1.5)

        val = (drone + melody) * 0.35 * master_env
        pan = 0.08 * math.sin(0.4 * t)
        left[i] = val * (1.0 - pan)
        right[i] = val * (1.0 + pan)

    return _write_stereo_wav(out_wav, left, right)


def generate_sfx_clip(sfx_type: str, out_wav: Path) -> Path:
    """Synthesize clean short SFX clips so zero external paid assets are needed."""
    rng = random.Random(42)
    if sfx_type == "temple_bell":
        dur = 2.4
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.exp(-2.2 * t)
            v = env * (
                0.5 * math.sin(2 * math.pi * 660 * t)
                + 0.3 * math.sin(2 * math.pi * 1320 * t)
                + 0.2 * math.sin(2 * math.pi * 1985 * t)
            )
            l[i] = r[i] = v * 0.55
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type == "sparkle":
        dur = 1.4
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        freqs = [1046.5, 1318.5, 1568.0, 2093.0]
        for i in range(n):
            t = i / SAMPLE_RATE
            v = 0.0
            for idx, f in enumerate(freqs):
                dt = t - idx * 0.14
                if dt > 0:
                    v += math.exp(-4.5 * dt) * math.sin(2 * math.pi * f * dt) * 0.28
            l[i] = v
            r[i] = v * 0.9
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type in ("rain", "wind", "water"):
        dur = 3.0
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        prev_l = 0.0
        prev_r = 0.0
        alpha = 0.08 if sfx_type == "wind" else 0.22
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.sin(math.pi * min(1.0, t / dur))
            nl = rng.uniform(-1, 1)
            nr = rng.uniform(-1, 1)
            prev_l = prev_l + alpha * (nl - prev_l)
            prev_r = prev_r + alpha * (nr - prev_r)
            l[i] = prev_l * 0.28 * env
            r[i] = prev_r * 0.28 * env
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type == "thunder":
        dur = 2.6
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        prev_l = 0.0
        prev_r = 0.0
        for i in range(n):
            t = i / SAMPLE_RATE
            attack = min(1.0, t / 0.08)
            decay = math.exp(-1.35 * t)
            rumble_mod = 0.72 + 0.28 * math.sin(2 * math.pi * 3.8 * t)
            env = attack * decay * rumble_mod
            nl = rng.uniform(-1, 1)
            nr = rng.uniform(-1, 1)
            prev_l = prev_l + 0.035 * (nl - prev_l)
            prev_r = prev_r + 0.035 * (nr - prev_r)
            sub = 0.22 * math.sin(2 * math.pi * 52 * t)
            l[i] = max(-1.0, min(1.0, (prev_l * 1.8 + sub) * env))
            r[i] = max(-1.0, min(1.0, (prev_r * 1.8 + sub) * env))
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type == "forest_birds":
        dur = 3.2
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        chirps = [(0.25, 2100, 2900, 0.14), (0.55, 2400, 3200, 0.12), (1.4, 1950, 2700, 0.16), (2.3, 2250, 3050, 0.13)]
        for i in range(n):
            t = i / SAMPLE_RATE
            v = 0.0
            for start, f0, f1, cdur in chirps:
                dt = t - start
                if 0 <= dt <= cdur:
                    p = dt / cdur
                    env = math.sin(math.pi * p)
                    f = f0 + (f1 - f0) * math.sin(math.pi * p * 0.85)
                    v += 0.2 * env * math.sin(2 * math.pi * f * dt)
            l[i] = v * 0.9
            r[i] = v * 1.0
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type == "magic_hum":
        dur = 2.8
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.sin(math.pi * min(1.0, t / dur)) ** 0.8
            v = 0.22 * env * (
                math.sin(2 * math.pi * 392.0 * t)
                + 0.45 * math.sin(2 * math.pi * 587.33 * t)
                + 0.25 * math.sin(2 * math.pi * 783.99 * t + math.sin(t * 4.5))
            )
            l[i] = v * (0.9 + 0.1 * math.sin(t * 2.0))
            r[i] = v * (0.9 - 0.1 * math.sin(t * 2.0))
        return _write_stereo_wav(out_wav, l, r)

    if sfx_type == "village_cheer":
        dur = 2.4
        n = int(dur * SAMPLE_RATE)
        l = [0.0] * n
        r = [0.0] * n
        notes = [523.25, 659.25, 783.99, 1046.5]
        for i in range(n):
            t = i / SAMPLE_RATE
            v = 0.0
            for idx, f in enumerate(notes):
                dt = t - idx * 0.18
                if dt > 0:
                    v += 0.2 * math.exp(-2.4 * dt) * (
                        math.sin(2 * math.pi * f * dt) + 0.3 * math.sin(2 * math.pi * f * 2 * dt)
                    )
            l[i] = v
            r[i] = v * 0.95
        return _write_stereo_wav(out_wav, l, r)

    # Subtle transition / birds / default chime
    dur = 0.8
    n = int(dur * SAMPLE_RATE)
    l = [0.0] * n
    r = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * t / dur)
        f = 420 + 480 * (t / dur)
        l[i] = r[i] = 0.18 * env * math.sin(2 * math.pi * f * t)
    return _write_stereo_wav(out_wav, l, r)


def mix_story_audio(story_spec: Dict[str, Any], work_dir: Path, out_wav: Path) -> Path:
    """Concatenate scene + outro narrations, mix ducked mood BGM & timed SFX."""
    work_dir.mkdir(parents=True, exist_ok=True)
    scenes = story_spec.get("scenes", [])
    branding = story_spec.get("branding", {})
    total_dur = float(story_spec.get("totalDurationSec", 60.0))

    # 1. Build combined narration track timed to exact scene durations
    narration_parts: List[str] = []
    inputs: List[str] = []
    filter_steps: List[str] = []
    idx = 0

    for scene in scenes:
        wav_path = scene.get("audioWav")
        dur = float(scene.get("durationSec", 5.0))
        if wav_path and Path(wav_path).exists():
            inputs.extend(["-i", wav_path])
            filter_steps.append(f"[{idx}:a]apad=whole_dur={dur:.3f},atrim=0:{dur:.3f}[a{idx}]")
            narration_parts.append(f"[a{idx}]")
            idx += 1

    if branding.get("includeOutro", True) and branding.get("outroAudioWav") and Path(branding["outroAudioWav"]).exists():
        odur = float(branding.get("outroDurationSec", 9.5))
        inputs.extend(["-i", branding["outroAudioWav"]])
        filter_steps.append(f"[{idx}:a]apad=whole_dur={odur:.3f},atrim=0:{odur:.3f}[a{idx}]")
        narration_parts.append(f"[a{idx}]")
        idx += 1

    narration_wav = work_dir / "combined_narration.wav"
    if idx == 0:
        raise RuntimeError("No narration audio files found to mix.")

    filter_complex = ";".join(filter_steps) + f";{''.join(narration_parts)}concat=n={idx}:v=0:a=1[out]"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            *inputs,
            "-filter_complex",
            filter_complex,
            "-map",
            "[out]",
            "-ac",
            "2",
            "-ar",
            str(SAMPLE_RATE),
            str(narration_wav),
        ],
        check=True,
    )

    # 2. Generate mood BGM & optional SFX
    bgm_wav = work_dir / "bgm.wav"
    generate_mood_bgm(story_spec.get("mood", "devotional"), total_dur + 0.5, bgm_wav)

    sfx_inputs: List[str] = []
    sfx_filters: List[str] = []
    sfx_labels: List[str] = []
    sfx_idx = 2  # 0=narration, 1=bgm

    for scene in scenes:
        start_ms = int(float(scene.get("startSec", 0.0)) * 1000)
        for sfx in scene.get("sfx", []):
            stype = sfx.get("type", "temple_bell")
            at_ms = start_ms + int(float(sfx.get("atSec", 0.3)) * 1000)
            vol = float(sfx.get("volume", 0.4))
            clip_path = work_dir / f"sfx_{stype}.wav"
            if not clip_path.exists():
                generate_sfx_clip(stype, clip_path)
            sfx_inputs.extend(["-i", str(clip_path)])
            sfx_filters.append(f"[{sfx_idx}:a]volume={vol:.2f},adelay={at_ms}|{at_ms}[s{sfx_idx}]")
            sfx_labels.append(f"[s{sfx_idx}]")
            sfx_idx += 1

    # 3. Duck BGM under narration using sidechaincompress and master to -14 LUFS
    duck_chain = (
        "[0:a]asplit=2[voice][voice_sc];"
        "[1:a]volume=0.38[bgm_base];"
        "[bgm_base][voice_sc]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=350[bgm_ducked];"
    )
    if sfx_labels:
        sfx_chain = ";".join(sfx_filters) + ";"
        all_mix_inputs = f"[voice][bgm_ducked]{''.join(sfx_labels)}"
        n_mix = 2 + len(sfx_labels)
    else:
        sfx_chain = ""
        all_mix_inputs = "[voice][bgm_ducked]"
        n_mix = 2

    fade_out_start = max(0.5, total_dur - 1.2)
    final_filter = (
        f"{duck_chain}{sfx_chain}"
        f"{all_mix_inputs}amix=inputs={n_mix}:duration=first:normalize=0,"
        f"afade=t=in:st=0:d=0.3,afade=t=out:st={fade_out_start:.2f}:d=1.0,"
        f"loudnorm=I=-14:TP=-1.5:LRA=11[master]"
    )

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(narration_wav),
            "-i",
            str(bgm_wav),
            *sfx_inputs,
            "-filter_complex",
            final_filter,
            "-map",
            "[master]",
            "-ac",
            "2",
            "-ar",
            str(SAMPLE_RATE),
            str(out_wav),
        ],
        check=True,
    )
    return out_wav
