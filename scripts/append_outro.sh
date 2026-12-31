#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <input_video.mp4> [output_video.mp4]"
  exit 1
fi

INPUT="$1"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUTRO="$ROOT/output/gujju_toons_outro.mp4"
OUTPUT="${2:-${INPUT%.mp4}_with_outro.mp4}"

ffmpeg -y -i "$INPUT" -i "$OUTRO" \
  -filter_complex "[0:v]fps=30,scale=1080:1920,setsar=1,format=yuv420p[v0];[1:v]fps=30,scale=1080:1920,setsar=1,format=yuv420p[v1];[0:a]aresample=44100,aformat=channel_layouts=stereo[a0];[1:a]aresample=44100,aformat=channel_layouts=stereo[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -preset medium -crf 18 -maxrate 10M -bufsize 20M -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 192k -movflags +faststart "$OUTPUT"

echo "Created: $OUTPUT"
