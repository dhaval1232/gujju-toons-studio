"""Shared Gujju Toons signature voice profile used across all videos."""

import subprocess
from pathlib import Path
import edge_tts

SIGNATURE_VOICE = "gu-IN-NiranjanNeural"
SIGNATURE_RATE = "+24%"
INTER_LINE_PAUSE_SEC = 0.12

# Trim awkward internal TTS pauses, smooth robotic high-freq hiss (lowpass 11k),
# add natural chest warmth (200Hz), and gently compress for Reel clarity.
NATURAL_VOICE_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:"
    "stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB,"
    "highpass=f=85,lowpass=f=11000,"
    "equalizer=f=200:t=q:w=1.0:g=2.0,"
    "acompressor=threshold=-18dB:ratio=2.2:attack=12:release=150"
)

LOUDNORM_FILTER = "loudnorm=I=-14:TP=-1.0:LRA=8"


async def synthesize_signature_line(
    text: str,
    out_wav: Path,
    rate: str = SIGNATURE_RATE,
    pitch: str = "+0Hz",
) -> None:
    """Synthesize a single Gujarati line using the consistent Gujju Toons voice."""
    raw_mp3 = out_wav.with_suffix(".mp3")
    comm = edge_tts.Communicate(text, SIGNATURE_VOICE, rate=rate, pitch=pitch)
    await comm.save(str(raw_mp3))

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(raw_mp3),
            "-af", NATURAL_VOICE_FILTER,
            "-ar", "44100", "-ac", "2", str(out_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
