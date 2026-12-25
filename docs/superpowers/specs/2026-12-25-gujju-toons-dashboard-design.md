# Gujju Toons Dashboard (GitHub + Vercel) — Design Doc

**Date:** 2026-12-25  
**Workspace:** `/Users/nb/Personal/video-editor/dashboard`  
**Stack:** Next.js (App Router, TypeScript, Tailwind CSS) deployed on **Vercel**, connected to **GitHub**.

## 1. Purpose
Provide a live web dashboard for **Gujju Toons** to track **YouTube Shorts** and **Instagram Reels** performance alongside the local story catalog (`stories/*.json`).

## 2. Features
- **YouTube Analytics (`/api/analytics`):** Fetches channel stats (subscribers, total views, video count) and recent videos via YouTube Data API v3 (`YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID`).
- **Instagram Reels Analytics (`/api/analytics`):** Fetches profile stats (followers, media count) and recent Reels insights (views, likes, comments) via Meta Graph API (`IG_USER_ID`, `IG_ACCESS_TOKEN`).
- **Graceful Demo Mode:** Until API keys are added to Vercel Environment Variables, the dashboard displays clearly labeled sample metrics + a Setup Status indicator so the live site works immediately.
- **Story Catalog:** Reads `../stories/*.json` at build/request time to list all created stories (Ambaji Temple, Vikram & Betal) and their status.
- **UI:** Dark royal-purple & gold **Gujju Toons** theme featuring `/public/logo.png`.

## 3. GitHub & Vercel Deployment
- `.gitignore` excludes `build/`, `output/*.mp4`, `config/youtube_token.json`, `config/youtube_client_secret.json`, `config/instagram.json`, `.env*`, and `node_modules/`.
- Push repo to GitHub (`gujju-toons-studio`) and link `dashboard/` as Root Directory on Vercel (`dpdhaval1232-6023`).
