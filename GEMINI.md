# Gujju Toons Video Production Rules (Always On)

These rules are **mandatory** for every video created, updated, or re-rendered in this repository. Never override them with older template values (such as `+22%` / `+24%` voice rates or the legacy Remotion `GujjuToonsOutro.tsx` component) unless the user explicitly says to change the channel standard.

## 1. Locked Signature Voice & Speed
- **Primary Voice:** `gu-IN-NiranjanNeural` (Edge TTS)
- **Locked Default Rate:** **`+28%`** (`SIGNATURE_RATE` in `scripts/voice_profile.py` and `DEFAULT_RATE` in `engine/voice_and_subtitles.py`).
- **Even if a story brief mentions `+22%` or `+24%`, ALWAYS confirm/use `+28%` unless the user explicitly requests a different speed override for that specific run.**
- **Style Presets (`engine/voice_and_subtitles.py`):**
  - `storyteller` / `male`: `gu-IN-NiranjanNeural`, **`+28%`**, `+0Hz`
  - `suspense`: `gu-IN-NiranjanNeural`, `+24%`, `-4Hz`
  - `devotional`: `gu-IN-NiranjanNeural`, `+20%`, `-2Hz`
  - `emotional`: `gu-IN-NiranjanNeural`, `+18%`, `-3Hz`
  - `kids` / `female`: `gu-IN-DhwaniNeural`, `+22%`, `+3Hz` / `+0Hz`
- **Audio Mastering:** 44.1 kHz / 48 kHz stereo, warm chest EQ (200 Hz) + lowpass 11 kHz + sidechain-ducked copyright-free mood BGM + `-14 LUFS` loudnorm.
- **No Artificial Rushing:** Keep `atempo = 1.00x` whenever narration fits inside the target story window (~49.5–50.0s before the outro). Never compress speech aggressively just to hit fixed scene boundaries.

## 2. Official Universal Outro (MANDATORY)
- **ALWAYS append the official pre-rendered master file:** `output/gujju_toons_outro.mp4` (`1080×1920`, `30 fps`, H.264 + AAC stereo `44.1 kHz`, **`9.96s`**).
- **Source of Truth:** `renderer/outro.html` + `scripts/generate_outro_audio.py` + `scripts/render_outro.mjs`.
- **Attach Using:** `scripts/append_outro.sh <story_body.mp4> <final_output.mp4>` (or equivalent FFmpeg concat filter matching 30fps, `1080:1920`, `setsar=1`, stereo `44100`, H.264 CRF 18 `yuv420p`, AAC 192k, `+faststart`).
- **NEVER use `video-engine/src/components/GujjuToonsOutro.tsx`** (legacy brown-background component with wrapped buttons and subtitle overlay). Always set `"includeOutro": false` when rendering Remotion story compositions so the official `output/gujju_toons_outro.mp4` is appended cleanly as the final segment with **no subtitles overlaid on the outro**.
- **Duration Budget for 60s Shorts/Reels:** Target the **story body at ~49.5–50.0s** so `story_body + 9.96s official outro = ~59.5–60.0s`.

## 3. Branding, Subtitles & Video Specs
- **Format:** `1080×1920` (9:16), `30 fps`, H.264 (`yuv420p`, CRF 18), AAC stereo, `+faststart`.
- **Logo/Watermark:** Always use the original unmodified `assets/gujju_toons_logo.png` (copied to `video-engine/public/logo.png`) in the top-right corner during story scenes.
- **Subtitles:** Warm cream parchment card (`#f6ecd4`, border `#c9a86a`), dark brown `Noto Sans Gujarati` Bold (`#2c1810`), **crimson red active-word highlight (`#c62828`)**, max 2 lines, `bottomOffset: 240`. Always export a matching `output/<id>_subtitles.srt` (story scenes only, matching the story body timeline).
- **Thumbnails & Covers:** Always export **both**:
  - `output/<id>_yt_thumbnail.png` (1080×1920, clear of top-right logo)
  - `output/<id>_ig_cover.png` (1080×1920, hero & critical text centered inside `1080×1080` safe zone for 1:1 / 4:5 grid crop)
- **Real / News Stories:** Verify all factual claims before rendering, never invent incidents or dialogues, display the persistent **`સાચી ઘટના પર આધારિત એનિમેશન`** pill top-left on all story scenes, depict safety/supervision accurately, and include synthetic/AI disclosure notes in both `*_youtube.md` and `*_instagram.md`.

## 4. Verification Before Finishing
- Verify rendered MP4 via `ffprobe` (`1080×1920`, `30 fps`, audio present, total duration `≤ 60.0s` for Shorts/Reels).
- Extract and visually inspect at least one frame per story scene **plus** a frame from the appended **official outro** (confirm purple/festive gradient, rotating golden rays, 2×2 button grid, `@GujjuToons` pill, and zero outro subtitles).
- Inspect both `*_yt_thumbnail.png` and `*_ig_cover.png`.

For the full step-by-step production workflow, activate the **`gujju-toons-production`** skill in `.agents/skills/gujju-toons-production/SKILL.md`.

## 5. Scheduling & Multi-Platform Publishing Rules (MANDATORY)
- **Single Scheduler Only:** `dashboard/vercel.json` (`schedules`, `timezone: "Asia/Kolkata"`, `07:30 AM` & `06:30 PM IST`) is the **ONLY** automatic trigger. **NEVER** add `on.schedule` back to `.github/workflows/publish_video.yml` (GitHub cron drifts 1–7+ hours and causes double-publishing).
- **No String Sorting / Strict Time Gate:** Always parse `scheduledFor` into IST `datetime` via `engine/queue_scheduler.py` (Python) and `dashboard/src/lib/queue.ts` (TypeScript). Never sort `"06:30 PM IST"` vs `"07:30 AM IST"` alphabetically, and never publish an item whose `scheduledFor` is in the future (>20 min ahead).
- **No Duplicate Slots & Safe MP4s:** Use `scripts/schedule_local_video.py` (reads `origin/main:config/cloud_queue.json`, blocks slot collisions, runs `ffprobe` checks, rebases before pushing). Keep MP4s in standard **`yuv420p`** (`-color_range tv`, BT.709) and ideally `≤ 90 MB`; always pass URL-encoded `video_url` to **BOTH** Instagram Reels and Facebook Page Videos to prevent HTTP 413.
- **Per-Platform Idempotency & Safe Workflows:** Always run publishes through `scripts/publish_queue_item.py` with `concurrency: gujju-toons-publish`, passing workflow inputs via `env:` vars (never raw `${{ inputs.* }}` inside bash strings). Preserve `platforms` on re-approve. Mark overall queue `status: "published"` **ONLY** when YouTube, Instagram, AND Facebook all succeed. On partial failure, mark `"partial"`, save queue state, exit non-zero, and retry **only missing platforms** (`Retry Missing` button or `platforms=instagram,facebook`). Keep Google OAuth consent screen **"In production"** and Meta tokens as never-expiring `PAGE` tokens.

For the full scheduling & publishing workflow, activate the **`gujju-toons-scheduling`** skill in `.agents/skills/gujju-toons-scheduling/SKILL.md`.

## 6. Local Blender & MCP Environment (Already Installed & Enabled)
- **Blender Version:** **`Blender 5.3.1`** installed at `/Applications/Blender.app/Contents/MacOS/Blender` on **Apple M4 (10-core Metal GPU)**.
- **Blender Lab MCP Add-on:** Official **Blender Lab MCP v1.0.3** extension is **installed and enabled** with Auto Start (`localhost:9876`, `/Users/nb/Library/Application Support/Blender/5.3/extensions/lab_blender_org/mcp/`).
- **MCP Rules:** Never call `bpy.ops.wm.read_factory_settings()` in the live connected MCP session (it unloads the MCP add-on); remove objects/datablocks cleanly instead. For headless batch rendering (e.g. Cycles Metal GPU animations), `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P <script.py> -- ...` requires Metal GPU access outside the sandbox.
- **Audio Key Rule (Avoid Silent Videos!):** `engine.voice_and_subtitles.build_story_voiceovers()` emits **`audioWav`** (NOT `voiceWav`). Always verify `voice_full.wav` and the final MP4 with `ffmpeg -af volumedetect` (confirm `mean_volume` is around `-18 dB` to `-20 dB`, never `-91 dB` silence) before handing off or scheduling.

## 7. Default Multi-Agentic Production Mode (Always On)
- For any new end-to-end video creation request in this repository, **default to the multi-agent pipeline** defined in `.agents/skills/gujju-toons-agentic/SKILL.md` (either via `run_workflow` using `scripts/agentic_pipeline_workflow.py` or specialized sub-agents):
  1. **Story & Fact Researcher** (`.agents/skills/gujju-toons-story/SKILL.md`)
  2. **Audio & Subtitle Engineer** (`.agents/skills/gujju-toons-audio/SKILL.md`) — runs in parallel with Visuals once `stories/<id>.json` is ready
  3. **Visual & Scene Builder** (`.agents/skills/gujju-toons-visual/SKILL.md`) — runs in parallel with Audio
  4. **Render & QA Verifier** (`.agents/skills/gujju-toons-qa/SKILL.md`) — mandatory `ffprobe`, `volumedetect`, and frame/outro/thumbnail inspection before finishing
  5. **Queue Scheduler** (`.agents/skills/gujju-toons-scheduling/SKILL.md`) — only when scheduling/dashboard upload is requested
- For small single-step fixes (e.g., tweaking a subtitle or re-scheduling an existing MP4), run only the relevant specialist skill directly.
