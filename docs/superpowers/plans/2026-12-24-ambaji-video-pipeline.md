# Ambaji Temple 9:16 Short Video Pipeline Implementation Plan

**Goal:** Build a reusable local 9:16 video generation pipeline and produce `output/ambaji_chamatkar.mp4` (60s, 1080×1920, 30fps, Gujarati voiceover + devotional music + 3D-illustrated scenes + 2D motion graphics).

**Architecture:** Story data lives in `stories/ambaji.json`. Scene images (9:16) are generated via `image-generator`. `scripts/generate_audio.py` generates Gujarati neural voiceover via `edge-tts` (`gu-IN-DhwaniNeural`) and synthesizes devotional temple bell + ambient drone music mixed with `ffmpeg`. `renderer/index.html` renders each frame at `window.renderAt(t)` on an HTML5 Canvas, driven by `scripts/render_video.mjs` (headless Google Chrome via CDP) piping raw RGBA/PNG frames to `ffmpeg` to produce the final MP4.

**Tech Stack:** Python 3 (`edge-tts`, `wave`, `math`, `json`), Node.js v24 (built-in WebSocket/CDP), Google Chrome headless, FFmpeg.

**Spec:** `docs/superpowers/specs/2026-12-24-ambaji-video-pipeline-design.md`

---

### Task 1: Story Spec & Directory Setup
- Create `stories/ambaji.json` with all 7 scenes, timings, Gujarati voiceover lines, subtitle highlight words, and ending card.

### Task 2: Generate 7 Cinematic 3D-Style 9:16 Scene Images
- Generate `assets/scenes/scene_01.png` through `assets/scenes/scene_07.png` using `image-generator` in 9:16 vertical format.
- Ensure `scene_05.png` depicts the sacred **Shree Visa Yantra** (geometric yantra on golden altar, NO idol).

### Task 3: Gujarati Voiceover & Devotional Audio (`scripts/generate_audio.py`)
- Generate per-scene MP3 voiceovers using `edge-tts` (`gu-IN-DhwaniNeural`).
- Synthesize temple bell chimes + soft devotional tanpura/flute-like ambient pad in Python (`wave`/`struct`/`math`).
- Mix voiceover + background music with ducking via `ffmpeg` into `build/audio_mix.wav`, outputting exact scene timestamps to `build/timings.json`.

### Task 4: HTML5 Canvas Motion-Graphics Renderer (`renderer/index.html`)
- Implement `window.renderAt(t)` for 1080×1920 canvas:
  - Smooth Ken Burns pan/zoom per scene + crossfade transitions.
  - Floating golden dust particles, warm vignette, diya flicker glow.
  - Animated rotating sacred **Shree Visa Yantra** overlay during scene 5 (30–40s).
  - Top title badge (`માના દરબારમાં એક ચમત્કાર`) in scene 1.
  - Bottom Gujarati subtitle box (dark rounded rect, gold border, highlighted keywords).
  - Ending devotional card (55–60s): `મા અંબા સૌના જીવનમાં સુખ, શાંતિ અને સમૃદ્ધિ આપે. જય અંબે મા.`

### Task 5: Headless Chrome Frame Capture & Final Mux (`scripts/render_video.mjs`)
- Launch headless Chrome with `--remote-debugging-port` and connect via Node 24 built-in `WebSocket` (zero npm packages).
- Capture 1800 frames (60s × 30fps) as PNG/JPEG buffers and pipe to `ffmpeg` with `build/audio_mix.wav` -> `output/ambaji_chamatkar.mp4`.
- Verify duration, resolution, audio streams, and inspect key frames.
