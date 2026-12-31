---
name: gujju-toons-scheduling
description: >-
  Mandatory scheduling, queuing, multi-platform publishing (YouTube Shorts, Instagram Reels,
  Facebook Page), partial-publish recovery, and retry workflow for Gujju Toons. Use whenever
  scheduling videos, modifying workflows/crons/queue logic, diagnosing missed or double posts,
  or retrying failed platforms.
---

# Gujju Toons Scheduling & Multi-Platform Publishing Runbook

This skill prevents double-publishing, wrong-order publishing, early evening posts, HTTP 413 Facebook failures, and silent partial publishes. Follow every rule below strictly.

## 1. Single Authoritative Scheduler (NO Duplicate Crons)
- **ONLY `dashboard/vercel.json` (`schedules`, `timezone: "Asia/Kolkata"`) triggers scheduled publishes:**
  - Morning slot: `30 7 * * *` (`07:30 AM IST`)
  - Evening slot: `30 18 * * *` (`06:30 PM IST`)
- **NEVER add `on.schedule` back to `.github/workflows/publish_video.yml` or any other GitHub workflow.** GitHub Actions cron drifts 1–7+ hours and causes double-publishing alongside Vercel.
- **Keep `concurrency: { group: gujju-toons-publish, cancel-in-progress: false }`** on BOTH `publish_video.yml` and `publish_cloud_mp4.yml` so two publishes never race on `config/cloud_queue.json`.

## 2. Chronological Parsing & Strict Due-Time Gate
- **NEVER sort `scheduledFor` strings alphabetically** (`"06:30 PM IST" < "07:30 AM IST"` alphabetically!).
  - Python: always use `engine.queue_scheduler` (`parse_scheduled_for`, `select_due_items`, `next_available_ist_slot`, `find_slot_conflicts`).
  - TypeScript: always use `dashboard/src/lib/queue.ts` (`parseScheduledForMs`, `compareQueueItemsChronologically`, `isDueNow`).
- **Strict Due-Time Gate:** Scheduled triggers MUST ONLY publish an `approved` video whose parsed `scheduledFor` IST time is `<= now + 20 minutes`.
- **Never fall back to an old hardcoded story JSON** when no queued video is due. Skip cleanly with exit code `0`.
- **One video per unique slot:** Never schedule two `approved` videos for the same timestamp (e.g., both on `06:30 PM IST`). `scripts/schedule_local_video.py` blocks collisions automatically unless `--force-slot` is explicitly passed.

## 3. MP4 Compatibility & Size Guardrails (Before Scheduling)
Every video scheduled via `scripts/schedule_local_video.py` MUST pass:
- Resolution: `1080×1920` (9:16), `30 fps`, stereo AAC `44.1 kHz`, duration `≤ 60.0s`.
- Pixel format: **`yuv420p`** (`-color_range tv`, BT.709) — avoid `yuvj420p` (enforced in `scripts/append_outro.sh`).
- File size target: **`≤ 65 MB`** (hard warning above **`90 MB`**; direct multipart Facebook upload disabled above **`95 MB`**).
- If an MP4 is too large (e.g. > 90 MB from heavy 3D/underwater grain), re-encode before uploading:
  ```bash
  ffmpeg -y -i input.mp4 -c:v libx264 -preset medium -crf 20 -maxrate 8M -bufsize 16M -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy -movflags +faststart output_opt.mp4
  ```
- Always use `scripts/publish_queue_item.py` (never inline YAML Python) — it passes the public GitHub Releases `video_url` to **BOTH** Instagram Reels AND Facebook Page Videos (`file_url`), eliminating HTTP 413 errors.

## 4. Per-Platform Idempotency & No Silent Failures
Every item in `config/cloud_queue.json` tracks all 3 platforms individually:
```json
"platforms": {
  "youtube": { "status": "published", "id": "...", "url": "..." },
  "instagram": { "status": "published", "id": "...", "url": "..." },
  "facebook": { "status": "failed", "error": "...", "attempts": 1 }
}
```
- **Overall `status` rules:**
  - `published`: ALL configured platforms (`youtube`, `instagram`, `facebook`) have `status == "published"`.
  - `partial`: at least 1 succeeded AND at least 1 failed.
  - `failed`: 0 succeeded.
- **Never mark a partial publish as `published` or exit `0`.** `scripts/publish_queue_item.py` saves the updated `config/cloud_queue.json` and exits `1` so GitHub Actions shows red ❌ immediately.
- **Never re-upload to a platform that is already `published`.** Always retry ONLY missing platforms:
  - From Dashboard: click **`Retry Missing`** on the `Partial Publish` / `Publish Failed` card.
  - From CLI (GitHub workflow):
    ```bash
    gh workflow run publish_cloud_mp4.yml -f video_name=<file.mp4> -f platforms=instagram,facebook
    ```
    (Keep `force_platforms=false` so already-published platforms are skipped automatically.)

## 5. Workflow Safety & Git Queue Sync Discipline
- **Pass workflow inputs via `env:` vars** (`INPUT_MODE`, `INPUT_VIDEO_NAME`, `INPUT_TITLE`, `INPUT_PLATFORMS`, `INPUT_FORCE_PLATFORMS`) — never interpolate `${{ inputs.* }}` directly into bash double-quoted strings (titles with `"`, `$`, or backticks will break the script).
- **URL-encode `video_url` filenames** with `urllib.parse.quote()` (`scripts/publish_queue_item.py`).
- **Preserve `platforms` on re-approve:** Dashboard `cloud-queue` approve action must keep existing `platforms` IDs so a re-approved video never double-uploads to an already-published platform.
- **Read from `origin/main` before scheduling:** Before checking slot conflicts or updating `config/cloud_queue.json`, ALWAYS `git fetch origin main` and load `origin/main:config/cloud_queue.json` (never trust a stale local file).
- `scripts/schedule_local_video.py` always runs `git pull --rebase --autostash origin main` with retry before pushing.

## 6. Post-Schedule & Post-Publish Verification Checklist
1. **After scheduling:** Confirm the new video appears in `config/cloud_queue.json` on `origin/main` with the exact IST slot (`07:30 AM IST` or `06:30 PM IST`), no duplicate slot, and MP4 exists in GitHub Release `studio-renders`.
2. **After publish time:** Check `gh run list --limit 5` and verify:
   - Workflow succeeded (green ✅) — NOT red ❌ (`partial`/`failed`).
   - Log prints `[YouTube] Published`, `[Instagram] Published Reel ID`, AND `[Facebook] Published Page Video ID`.
   - Confirm `config/cloud_queue.json` on `origin/main` has `"status": "published"` and all 3 platforms marked `"published"`.
3. **Token Health Checks:**
   - **Meta (`FB_CONFIG_JSON` / `IG_CONFIG_JSON`):** If any Graph API error repeats (HTTP 400 / OAuthException code 190), verify `debug_token` confirms `type: PAGE`, `is_valid: True`, `expires_at: 0`, and that GitHub Secrets match local valid tokens.
   - **YouTube (`YT_TOKEN_JSON`):** Keep the Google Cloud OAuth Consent Screen **"In production"** (if left in "Testing", refresh tokens expire every 7 days).
4. **Keep `render_outro.mjs` & `append_outro.sh` in `yuv420p` (`-color_range tv`, BT.709)** so every video meets YouTube/Meta compatibility standards.
