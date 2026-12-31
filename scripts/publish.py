#!/usr/bin/env python3
"""Local publisher for YouTube Shorts (Data API v3) and Instagram Reels (Graph API)."""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT / "config"
YT_SECRET_PATH = CONFIG_DIR / "youtube_client_secret.json"
YT_TOKEN_PATH = CONFIG_DIR / "youtube_token.json"
IG_CONFIG_PATH = CONFIG_DIR / "instagram.json"
FB_CONFIG_PATH = CONFIG_DIR / "facebook.json"

YT_SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
GRAPH_API_VERSION = "v21.0"
FACEBOOK_DIRECT_UPLOAD_MAX_BYTES = 95 * 1024 * 1024  # Avoid HTTP 413 on multipart uploads.


def _is_retryable_status(status_code: int) -> bool:
    return status_code in (429, 500, 502, 503, 504)


def _request_with_retry(
    method: str,
    url: str,
    label: str,
    max_attempts: int = 3,
    backoff_sec: float = 3.0,
    **kwargs,
) -> requests.Response:
    """HTTP request helper with retry on transient network/5xx/429 errors."""
    last_exc: Exception | None = None
    last_resp: requests.Response | None = None
    for attempt in range(1, max_attempts + 1):
        try:
            resp = requests.request(method, url, **kwargs)
            last_resp = resp
            if resp.ok or not _is_retryable_status(resp.status_code) or attempt == max_attempts:
                return resp
            print(f"[{label}] Transient HTTP {resp.status_code} (attempt {attempt}/{max_attempts}), retrying...")
        except requests.RequestException as exc:
            last_exc = exc
            if attempt == max_attempts:
                raise
            print(f"[{label}] Network error (attempt {attempt}/{max_attempts}): {exc}, retrying...")
        time.sleep(backoff_sec * attempt)
    if last_resp is not None:
        return last_resp
    assert last_exc is not None
    raise last_exc


def publish_youtube(
    video_path: Path,
    title: str,
    description: str,
    tags: list[str],
    privacy: str = "public",
    dry_run: bool = False,
) -> str:
    """Upload a 9:16 video to YouTube Shorts."""
    if "#Shorts" not in title and "#Shorts" not in description:
        description = f"{description}\n\n#Shorts #GujjuToons #GujaratiStory"

    if dry_run:
        print(f"[DRY-RUN][YouTube] Would upload {video_path.name} | title={title!r} | privacy={privacy}")
        return "dry-run-yt-id"

    if not YT_SECRET_PATH.exists():
        raise FileNotFoundError(
            f"Missing {YT_SECRET_PATH}. Follow docs/PUBLISH_SETUP.md to download your free Google OAuth JSON."
        )

    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    creds = None
    if YT_TOKEN_PATH.exists():
        creds = Credentials.from_authorized_user_file(str(YT_TOKEN_PATH), YT_SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(str(YT_SECRET_PATH), YT_SCOPES)
            creds = flow.run_local_server(port=0)
        YT_TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")

    youtube = build("youtube", "v3", credentials=creds)
    body = {
        "snippet": {
            "title": title[:100],
            "description": description[:5000],
            "tags": tags,
            "categoryId": "24",  # Entertainment
            "defaultLanguage": "gu",
        },
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }

    media = MediaFileUpload(str(video_path), mimetype="video/mp4", chunksize=4 * 1024 * 1024, resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"[YouTube] Upload progress: {int(status.progress() * 100)}%")

    vid_id = response["id"]
    print(f"[YouTube] Published: https://youtube.com/shorts/{vid_id}")
    return vid_id


def publish_instagram(
    video_path: Path,
    caption: str,
    dry_run: bool = False,
    video_url: str | None = None,
) -> str:
    """Upload a 9:16 video as an Instagram Reel via Meta Graph API (video_url or Resumable)."""
    if dry_run:
        print(f"[DRY-RUN][Instagram] Would upload {video_path.name} | caption={caption[:60]!r}...")
        return "dry-run-ig-id"

    if IG_CONFIG_PATH.exists():
        cfg = json.loads(IG_CONFIG_PATH.read_text(encoding="utf-8"))
        ig_user_id = cfg["ig_user_id"]
        access_token = cfg["access_token"]
    elif os.environ.get("IG_USER_ID") and os.environ.get("IG_ACCESS_TOKEN"):
        ig_user_id = os.environ["IG_USER_ID"].strip()
        access_token = os.environ["IG_ACCESS_TOKEN"].strip()
    else:
        raise FileNotFoundError(
            f"Missing {IG_CONFIG_PATH} (or IG_USER_ID/IG_ACCESS_TOKEN env vars). Copy config/instagram.example.json -> config/instagram.json and fill credentials."
        )

    base_url = f"https://graph.facebook.com/{GRAPH_API_VERSION}"

    if video_url:
        # 1a. Create Reels container using public video_url (with retry on transient errors)
        init_resp = _request_with_retry(
            "POST",
            f"{base_url}/{ig_user_id}/media",
            "Instagram Container Init",
            data={
                "media_type": "REELS",
                "video_url": video_url,
                "caption": caption[:2200],
                "share_to_feed": "true",
                "access_token": access_token,
            },
            timeout=30,
        )
        _raise_with_body(init_resp, "Instagram Container Init")
        container_id = init_resp.json()["id"]
        print(f"[Instagram] Container created via video_url: {container_id}")
    else:
        # 1b. Create Reels resumable upload container
        init_resp = _request_with_retry(
            "POST",
            f"{base_url}/{ig_user_id}/media",
            "Instagram Resumable Init",
            data={
                "media_type": "REELS",
                "upload_type": "resumable",
                "caption": caption[:2200],
                "share_to_feed": "true",
                "access_token": access_token,
            },
            timeout=30,
        )
        _raise_with_body(init_resp, "Instagram Resumable Init")
        init_data = init_resp.json()
        container_id = init_data["id"]
        upload_uri = init_data["uri"]
        print(f"[Instagram] Container created: {container_id}")

        # 2. Upload local MP4 bytes directly to rupload.facebook.com
        file_size = video_path.stat().st_size
        with video_path.open("rb") as f:
            up_resp = requests.post(
                upload_uri,
                headers={
                    "Authorization": f"OAuth {access_token}",
                    "offset": "0",
                    "file_size": str(file_size),
                },
                data=f,
                timeout=300,
            )
        _raise_with_body(up_resp, "Instagram Video Upload")
        print("[Instagram] Video bytes uploaded, waiting for processing...")

    # 3. Poll container processing status
    for _ in range(45):
        st_resp = _request_with_retry(
            "GET",
            f"{base_url}/{container_id}",
            "Instagram Status Poll",
            params={"fields": "status_code,status", "access_token": access_token},
            timeout=20,
        )
        _raise_with_body(st_resp, "Instagram Status Poll")
        st = st_resp.json()
        code = st.get("status_code")
        if code == "FINISHED":
            break
        if code == "ERROR":
            raise RuntimeError(f"Instagram processing failed: {st}")
        time.sleep(4)
    else:
        raise TimeoutError("Instagram media processing timed out")

    # 4. Publish Reel
    pub_resp = _request_with_retry(
        "POST",
        f"{base_url}/{ig_user_id}/media_publish",
        "Instagram Media Publish",
        data={"creation_id": container_id, "access_token": access_token},
        timeout=30,
    )
    _raise_with_body(pub_resp, "Instagram Media Publish")
    media_id = pub_resp.json()["id"]
    print(f"[Instagram] Published Reel ID: {media_id}")
    return media_id


def _raise_with_body(resp: requests.Response, label: str) -> None:
    if not resp.ok:
        raise RuntimeError(f"[{label}] HTTP {resp.status_code}: {resp.text[:800]}")


def _resolve_fb_page_token(base_url: str, page_id: str, token: str) -> str:
    """Resolve a Page Access Token if a User token was provided, logging errors instead of swallowing them."""
    try:
        r2 = _request_with_retry(
            "GET",
            f"{base_url}/{page_id}",
            "Facebook Page Token Lookup",
            max_attempts=2,
            params={"fields": "access_token", "access_token": token},
            timeout=20,
        )
        if r2.ok and r2.json().get("access_token"):
            print("[Facebook] Resolved Page Access Token via /{page_id}?fields=access_token.")
            return str(r2.json()["access_token"])
        print(f"[Facebook][WARN] /{{page_id}}?fields=access_token HTTP {r2.status_code}: {r2.text[:300]}")
    except Exception as exc:
        print(f"[Facebook][WARN] /{{page_id}}?fields=access_token error: {exc}")

    try:
        r = _request_with_retry(
            "GET",
            f"{base_url}/me/accounts",
            "Facebook Accounts Lookup",
            max_attempts=2,
            params={"fields": "id,access_token", "access_token": token},
            timeout=20,
        )
        if r.ok:
            for p in r.json().get("data", []):
                if str(p.get("id")) == str(page_id) and p.get("access_token"):
                    print("[Facebook] Resolved Page Access Token via /me/accounts.")
                    return str(p["access_token"])
        else:
            print(f"[Facebook][WARN] /me/accounts HTTP {r.status_code}: {r.text[:300]}")
    except Exception as exc:
        print(f"[Facebook][WARN] /me/accounts error: {exc}")

    print("[Facebook][WARN] Using configured token directly without Page token exchange.")
    return token


def publish_facebook(
    video_path: Path,
    caption: str,
    dry_run: bool = False,
    video_url: str = "",
) -> str:
    """Publish a 9:16 video to a Facebook Page using the reliable single-call /{page_id}/videos endpoint.

    Prefers `file_url` (public CDN URL) whenever `video_url` is provided to avoid HTTP 413 errors
    on large MP4 files (>95 MB), falling back to multipart upload only for files under 95 MB.
    """
    if dry_run:
        print(f"[DRY-RUN][Facebook] Would upload {video_path.name} | video_url={bool(video_url)} | caption={caption[:60]!r}...")
        return "dry-run-fb-id"

    if FB_CONFIG_PATH.exists():
        cfg = json.loads(FB_CONFIG_PATH.read_text(encoding="utf-8"))
        page_id = str(cfg["page_id"]).strip()
        access_token = str(cfg["access_token"]).strip()
    elif os.environ.get("FB_PAGE_ID") and os.environ.get("FB_ACCESS_TOKEN"):
        page_id = os.environ["FB_PAGE_ID"].strip()
        access_token = os.environ["FB_ACCESS_TOKEN"].strip()
    else:
        raise FileNotFoundError(
            f"Missing {FB_CONFIG_PATH} (or FB_PAGE_ID/FB_ACCESS_TOKEN env vars). Copy config/facebook.example.json -> config/facebook.json and fill credentials."
        )

    base_url = f"https://graph.facebook.com/{GRAPH_API_VERSION}"
    page_token = _resolve_fb_page_token(base_url, page_id, access_token)
    file_size = video_path.stat().st_size if video_path.exists() else 0

    # 1. Preferred: let Meta pull directly from public video_url (avoids HTTP 413 on large files)
    if video_url:
        vid_resp = _request_with_retry(
            "POST",
            f"{base_url}/{page_id}/videos",
            "Facebook Page Video Publish (file_url)",
            data={"file_url": video_url, "description": caption[:2200], "access_token": page_token},
            timeout=120,
        )
        if vid_resp.ok:
            data = vid_resp.json()
            video_id = str(data.get("post_id") or data.get("id") or "")
            print(f"[Facebook] Published Page Video ID via file_url: {video_id}")
            return video_id
        print(f"[Facebook][WARN] file_url publish failed (HTTP {vid_resp.status_code}): {vid_resp.text[:500]}")
        if file_size > FACEBOOK_DIRECT_UPLOAD_MAX_BYTES:
            raise RuntimeError(
                f"[Facebook Page Video Publish] file_url failed (HTTP {vid_resp.status_code}: {vid_resp.text[:500]}) "
                f"and local file is {file_size / (1024 * 1024):.1f} MB (>95 MB limit for multipart upload)."
            )

    # 2. Direct multipart upload (only safe for files <= 95 MB)
    if file_size > FACEBOOK_DIRECT_UPLOAD_MAX_BYTES:
        raise RuntimeError(
            f"[Facebook Page Video Publish] File is {file_size / (1024 * 1024):.1f} MB (>95 MB limit for multipart upload) "
            "and no video_url was provided."
        )

    with video_path.open("rb") as f:
        vid_resp = requests.post(
            f"{base_url}/{page_id}/videos",
            data={"description": caption[:2200], "access_token": page_token},
            files={"source": (video_path.name, f, "video/mp4")},
            timeout=300,
        )
    _raise_with_body(vid_resp, "Facebook Page Video Publish")
    data = vid_resp.json()
    video_id = str(data.get("post_id") or data.get("id") or "")
    print(f"[Facebook] Published Page Video ID: {video_id}")
    return video_id


def main() -> None:
    parser = argparse.ArgumentParser(description="Publish a Gujju Toons 9:16 video to YouTube & Instagram.")
    parser.add_argument("video", type=Path, help="Path to MP4 file")
    parser.add_argument("--title", required=True, help="Video title (YouTube)")
    parser.add_argument("--caption", default="", help="Fallback caption / description")
    parser.add_argument("--youtube-description", default="", help="Dedicated YouTube SEO description")
    parser.add_argument("--instagram-caption", default="", help="Dedicated Instagram Reels caption")
    parser.add_argument("--facebook-caption", default="", help="Dedicated Facebook Page Reels caption")
    parser.add_argument("--tags", default="GujjuToons,GujaratiStory,Shorts,Reels", help="Comma-separated tags")
    parser.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    parser.add_argument("--youtube", action="store_true", help="Upload to YouTube Shorts")
    parser.add_argument("--instagram", action="store_true", help="Upload to Instagram Reels")
    parser.add_argument("--facebook", action="store_true", help="Upload to Facebook Page Reels")
    parser.add_argument("--dry-run", action="store_true", help="Validate inputs without uploading")
    args = parser.parse_args()

    if not args.video.exists():
        sys.exit(f"Video not found: {args.video}")

    if not args.youtube and not args.instagram and not args.facebook:
        args.youtube = True
        args.instagram = True
        args.facebook = True

    yt_desc = args.youtube_description or args.caption or f"{args.title}\n\n#GujjuToons #GujaratiStory #Shorts"
    ig_cap = args.instagram_caption or args.caption or f"{args.title}\n\n#GujjuToons #GujaratiStory #GujaratiReels"
    fb_cap = args.facebook_caption or ig_cap
    tags = [t.strip() for t in args.tags.split(",") if t.strip()]

    if args.youtube:
        publish_youtube(args.video, args.title, yt_desc, tags, privacy=args.privacy, dry_run=args.dry_run)
    if args.instagram:
        publish_instagram(args.video, ig_cap, dry_run=args.dry_run)
    if args.facebook:
        publish_facebook(args.video, fb_cap, dry_run=args.dry_run)


if __name__ == "__main__":
    main()
