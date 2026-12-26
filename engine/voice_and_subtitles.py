"""Gujarati Voiceover & Word-Level Subtitle Engine for Gujju Toons.

Supports:
- Dynamic Edge TTS Gujarati voice listing (gu-IN-NiranjanNeural, gu-IN-DhwaniNeural)
- WordBoundary event capture + syllable-weighted alignment / faster-whisper fallback
- Custom uploaded voiceover audio support
- Per-scene WAV caching, silence trimming, warmth EQ, and -14 LUFS loudnorm
- Frame-accurate lip-sync energy envelope for character mouth animation
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import math
import re
import subprocess
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import edge_tts

DEFAULT_VOICE = "gu-IN-NiranjanNeural"
DEFAULT_RATE = "+22%"

VOICE_STYLE_PRESETS: Dict[str, Dict[str, str]] = {
    "storyteller": {"voiceId": "gu-IN-NiranjanNeural", "rate": "+22%", "pitch": "+0Hz"},
    "devotional": {"voiceId": "gu-IN-NiranjanNeural", "rate": "+16%", "pitch": "-2Hz"},
    "emotional": {"voiceId": "gu-IN-NiranjanNeural", "rate": "+14%", "pitch": "-3Hz"},
    "suspense": {"voiceId": "gu-IN-NiranjanNeural", "rate": "+18%", "pitch": "-4Hz"},
    "kids": {"voiceId": "gu-IN-DhwaniNeural", "rate": "+18%", "pitch": "+3Hz"},
    "male": {"voiceId": "gu-IN-NiranjanNeural", "rate": "+22%", "pitch": "+0Hz"},
    "female": {"voiceId": "gu-IN-DhwaniNeural", "rate": "+16%", "pitch": "+0Hz"},
}


async def list_gujarati_voices() -> List[Dict[str, str]]:
    """Dynamically fetch available Gujarati voices from Edge TTS."""
    try:
        voices = await edge_tts.list_voices()
        gu = [
            {
                "shortName": v["ShortName"],
                "gender": v.get("Gender", "Unknown"),
                "locale": v.get("Locale", "gu-IN"),
            }
            for v in voices
            if str(v.get("Locale", "")).lower().startswith("gu")
        ]
        if gu:
            return gu
    except Exception:
        pass
    return [
        {"shortName": "gu-IN-NiranjanNeural", "gender": "Male", "locale": "gu-IN"},
        {"shortName": "gu-IN-DhwaniNeural", "gender": "Female", "locale": "gu-IN"},
    ]


def _run_ffmpeg(args: List[str]) -> None:
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed: {res.stderr.strip()}")


def get_wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return round(frames / float(rate), 3)


def compute_lip_sync_envelope(wav_path: Path, fps: int = 30) -> List[float]:
    """Compute normalized [0..1] mouth openness per video frame from WAV RMS energy."""
    import struct

    with wave.open(str(wav_path), "rb") as wf:
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        framerate = wf.getframerate()
        raw = wf.readframes(wf.getnframes())

    if sampwidth != 2 or not raw:
        return [0.0]

    total_samples = len(raw) // (2 * n_channels)
    samples = struct.unpack(f"<{total_samples * n_channels}h", raw)
    if n_channels > 1:
        samples = samples[::n_channels]

    samples_per_frame = max(1, int(framerate / fps))
    envelope: List[float] = []
    peak = 1.0
    raw_rms: List[float] = []
    for i in range(0, len(samples), samples_per_frame):
        chunk = samples[i : i + samples_per_frame]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk))
        raw_rms.append(rms)
        if rms > peak:
            peak = rms

    for rms in raw_rms:
        norm = min(1.0, (rms / max(peak * 0.65, 1.0)))
        envelope.append(round(0.0 if norm < 0.08 else norm, 3))
    return envelope or [0.0]


async def _synthesize_edge_with_boundaries(
    text: str,
    raw_mp3: Path,
    voice_id: str,
    rate: str,
    pitch: str,
) -> List[Dict[str, Any]]:
    comm = edge_tts.Communicate(text, voice_id, rate=rate, pitch=pitch, boundary="WordBoundary")
    boundaries: List[Dict[str, Any]] = []
    with raw_mp3.open("wb") as f:
        async for chunk in comm.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                f.write(chunk["data"])
            elif ctype == "WordBoundary":
                offset_sec = chunk["offset"] / 10_000_000.0
                dur_sec = chunk["duration"] / 10_000_000.0
                boundaries.append(
                    {
                        "word": chunk["text"],
                        "start": round(offset_sec, 3),
                        "end": round(offset_sec + dur_sec, 3),
                    }
                )
    return boundaries


def _align_words_proportionally(text: str, total_dur: float, start_pad: float = 0.08) -> List[Dict[str, Any]]:
    """Fallback Gujarati word-level timing weighted by character/matra length."""
    words = [w for w in re.split(r"\s+", text.strip()) if w]
    if not words:
        return []
    usable = max(0.25, total_dur - start_pad - 0.12)
    weights = [max(1.5, len(w) + (1.2 if any(p in w for p in ["।", ",", ".", "!", "?"]) else 0.0)) for w in words]
    total_weight = sum(weights)
    cursor = start_pad
    aligned: List[Dict[str, Any]] = []
    for w, wt in zip(words, weights):
        dur = (wt / total_weight) * usable
        aligned.append({"word": w, "start": round(cursor, 3), "end": round(cursor + dur, 3)})
        cursor += dur
    return aligned


def group_words_into_caption_blocks(words: List[Dict[str, Any]], max_words_per_block: int = 7) -> List[Dict[str, Any]]:
    """Group word timestamps into clean <=2-line subtitle display blocks."""
    if not words:
        return []
    blocks: List[Dict[str, Any]] = []
    for i in range(0, len(words), max_words_per_block):
        slice_words = words[i : i + max_words_per_block]
        blocks.append(
            {
                "start": slice_words[0]["start"],
                "end": slice_words[-1]["end"],
                "text": " ".join(w["word"] for w in slice_words),
                "words": slice_words,
            }
        )
    return blocks


async def synthesize_scene_audio(
    *,
    scene_id: str,
    text: str,
    cache_dir: Path,
    voice_id: str = DEFAULT_VOICE,
    rate: str = DEFAULT_RATE,
    pitch: str = "+0Hz",
    fps: int = 30,
    custom_audio_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Generate/cache normalized WAV, word timings, caption blocks, and lip-sync envelope."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    key_src = f"{scene_id}|{text}|{voice_id}|{rate}|{pitch}|{custom_audio_path or ''}"
    cache_key = hashlib.sha256(key_src.encode("utf-8")).hexdigest()[:12]

    final_wav = cache_dir / f"{scene_id}_{cache_key}.wav"
    meta_json = cache_dir / f"{scene_id}_{cache_key}.json"
    if final_wav.exists() and meta_json.exists():
        return json.loads(meta_json.read_text(encoding="utf-8"))

    raw_audio = cache_dir / f"{scene_id}_{cache_key}_raw.mp3"
    boundaries: List[Dict[str, Any]] = []

    if custom_audio_path and custom_audio_path.exists():
        src_input = custom_audio_path
    else:
        boundaries = await _synthesize_edge_with_boundaries(text, raw_audio, voice_id, rate, pitch)
        src_input = raw_audio

    # Clean, trim trailing/leading silence slightly, apply warmth & loudnorm
    _run_ffmpeg(
        [
            "-i",
            str(src_input),
            "-af",
            "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-45dB,"
            "lowpass=f=11000,aresample=44100,loudnorm=I=-14:TP=-1.5:LRA=11,"
            "apad=pad_dur=0.25",
            "-ac",
            "2",
            "-ar",
            "44100",
            str(final_wav),
        ]
    )

    duration = get_wav_duration(final_wav)
    # Edge TTS Gujarati sometimes emits empty WordBoundary; use aligned fallback matched to final duration
    if len(boundaries) >= max(2, len(text.split()) // 2):
        # Scale boundary times slightly to fit trimmed/padded WAV duration cleanly
        max_b = max(b["end"] for b in boundaries) or duration
        scale = min(1.0, (duration - 0.15) / max_b) if max_b > duration else 1.0
        words = [
            {
                "word": b["word"],
                "start": round(b["start"] * scale, 3),
                "end": round(max(b["start"] * scale + 0.08, b["end"] * scale), 3),
            }
            for b in boundaries
        ]
    else:
        words = _align_words_proportionally(text, duration)

    caption_blocks = group_words_into_caption_blocks(words, max_words_per_block=7)
    lip_sync = compute_lip_sync_envelope(final_wav, fps=fps)

    result = {
        "sceneId": scene_id,
        "wavPath": str(final_wav),
        "durationSec": duration,
        "words": words,
        "captionBlocks": caption_blocks,
        "lipSync": lip_sync,
    }
    meta_json.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    if raw_audio.exists():
        raw_audio.unlink(missing_ok=True)
    return result


async def build_story_voiceovers(
    story_spec: Dict[str, Any],
    cache_dir: Path,
    custom_audio_map: Optional[Dict[str, Path]] = None,
) -> Dict[str, Any]:
    """Synthesize all scene voiceovers + outro voiceover and update scene durations."""
    voice_cfg = story_spec.get("voice", {})
    voice_id = voice_cfg.get("voiceId", DEFAULT_VOICE)
    rate = voice_cfg.get("rate", DEFAULT_RATE)
    style = voice_cfg.get("style", "storyteller")
    pitch = VOICE_STYLE_PRESETS.get(style, {}).get("pitch", "+0Hz")
    fps = int(story_spec.get("fps", 30))

    updated_scenes = []
    timeline_cursor = 0.0

    for scene in story_spec.get("scenes", []):
        sid = scene["id"]
        custom_path = custom_audio_map.get(sid) if custom_audio_map else None
        audio_info = await synthesize_scene_audio(
            scene_id=sid,
            text=scene["narration"],
            cache_dir=cache_dir,
            voice_id=voice_id,
            rate=rate,
            pitch=pitch,
            fps=fps,
            custom_audio_path=custom_path,
        )
        scene_dur = max(float(audio_info["durationSec"]), 2.8)
        scene_copy = dict(scene)
        scene_copy["durationSec"] = round(scene_dur, 3)
        scene_copy["startSec"] = round(timeline_cursor, 3)
        scene_copy["audioWav"] = audio_info["wavPath"]
        scene_copy["captionBlocks"] = audio_info["captionBlocks"]
        scene_copy["lipSync"] = audio_info["lipSync"]
        updated_scenes.append(scene_copy)
        timeline_cursor += scene_dur

    branding = dict(story_spec.get("branding", {}))
    if branding.get("includeOutro", True):
        outro_text = branding.get(
            "outroNarration",
            "આવી જ અવનવી અને રસપ્રદ વાર્તાઓ જોવા માટે આજે જ Gujju Toons ને ફોલો કરો. અને હા, વાર્તા ગમી હોય તો લાઈક અને શેર કરવાનું ભૂલતા નહીં.",
        )
        outro_audio = await synthesize_scene_audio(
            scene_id="gujju_outro",
            text=outro_text,
            cache_dir=cache_dir,
            voice_id=voice_id,
            rate=rate,
            pitch=pitch,
            fps=fps,
        )
        branding["outroAudioWav"] = outro_audio["wavPath"]
        branding["outroDurationSec"] = max(8.5, float(outro_audio["durationSec"]) + 0.6)
        branding["outroCaptionBlocks"] = outro_audio["captionBlocks"]
        branding["outroLipSync"] = outro_audio["lipSync"]

    out_spec = dict(story_spec)
    out_spec["scenes"] = updated_scenes
    out_spec["branding"] = branding
    out_spec["totalDurationSec"] = round(
        timeline_cursor + (branding.get("outroDurationSec", 0.0) if branding.get("includeOutro", True) else 0.0),
        3,
    )
    return out_spec
