#!/usr/bin/env python3
"""Delete all existing videos on the Gujju Toons Facebook Page and re-upload
all 9 final local MP4 videos cleanly using single-call POST /{page_id}/videos.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from scripts.publish import publish_facebook

FB_CFG = ROOT / "config" / "facebook.json"
OUT_DIR = ROOT / "output"

VIDEOS = [
    ("ambaji_chamatkar_with_outro.mp4", "શું તમે જાણો છો? અંબાજી મંદિરમાં મૂર્તિને બદલે વિસાયંત્રની પૂજા કેમ થાય છે? | Gujju Toons #Shorts #Reels"),
    ("vikram_betal_with_outro.mp4", "સિંહ સામે આવ્યો ત્યારે અજય અને વિજયમાંથી કોણે સાચી મિત્રતા નિભાવી? | Vikram Betal #Shorts #Reels"),
    ("vikram_betal_part2_hf_with_outro.mp4", "જાદુઈ અરીસો, ઊડતી ચાદર કે જાદુઈ દવા — રાજકુમારી કોને પરણશે? | Vikram Betal Part 2 #Shorts #Reels"),
    ("bhagvan_ni_pariksha_with_outro.mp4", "પોતે ભૂખ્યો હોવા છતાં બાળકે પોતાની રોટલી કૂતરાને કેમ આપી? | ભગવાનની પરીક્ષા #Shorts #Reels"),
    ("mini_salangpur_with_outro.mp4", "અમદાવાદના નિકોલમાં ૩૫ વીઘામાં બની રહ્યું છે મિની સાળંગપુર! | Gujju Toons #Shorts #Reels"),
    ("story_u4o23kgb.mp4", "સાચી શ્રદ્ધાનો ચમત્કાર | Gujarati Story #Shorts #Reels #GujjuToons"),
    ("jadui_kuvo_khedut.mp4", "ગરીબ ખેડૂતને મળ્યો જાદુઈ કૂવો! તેણે શું માંગ્યું? | Gujarati Story #Shorts #Reels #GujjuToons"),
    ("gujarat_bahadur_pilot.mp4", "172 જીવ બચાવનાર ગુજરાતી પાઇલટને ₹25 લાખનું સન્માન | Smit Machchhar #Shorts #Reels #GujjuToons"),
    ("rahasyamay_zad_boltu.mp4", "મધરાતે બોલતું રહસ્યમય ઝાડ! | Gujarati Mystery Story #Shorts #Reels #GujjuToons"),
]


def delete_all_existing(page_id: str, token: str, delay_sec: float = 3.0) -> int:
    url = f"https://graph.facebook.com/v21.0/{page_id}/videos?fields=id&limit=50&access_token={urllib.parse.quote(token)}"
    vids = json.loads(urllib.request.urlopen(url, timeout=20).read().decode()).get("data", [])
    print(f"[FB Sync] Found {len(vids)} existing videos to delete...")
    deleted = 0
    for v in vids:
        vid = v["id"]
        req = urllib.request.Request(
            f"https://graph.facebook.com/v21.0/{vid}?access_token={urllib.parse.quote(token)}",
            method="DELETE",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                print(f"  DELETED {vid}: {r.read().decode()}")
                deleted += 1
        except urllib.error.HTTPError as e:
            body = e.read().decode()[:240]
            print(f"  FAILED {vid}: HTTP {e.code} {body}")
            if "code\":4" in body:
                print("[FB Sync] Rate limit (#4) active. Please re-run after cooldown (15-30 min).")
                return -1
        time.sleep(delay_sec)
    return deleted


def main() -> int:
    parser = argparse.ArgumentParser(description="Cleanly delete & re-upload all Gujju Toons videos to Facebook Page.")
    parser.add_argument("--skip-delete", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--delay", type=float, default=6.0, help="Seconds between uploads to avoid Meta #4 rate limit")
    args = parser.parse_args()

    cfg = json.loads(FB_CFG.read_text(encoding="utf-8"))
    page_id, token = cfg["page_id"], cfg["access_token"]

    if not args.skip_delete and not args.dry_run:
        res = delete_all_existing(page_id, token, delay_sec=3.0)
        if res == -1:
            return 2

    for fname, caption in VIDEOS:
        path = OUT_DIR / fname
        if not path.exists():
            print(f"[FB Sync][SKIP] Missing file: {path}")
            continue
        print(f"[FB Sync] Uploading {fname}...")
        vid_id = publish_facebook(path, caption, dry_run=args.dry_run)
        print(f"  -> OK: {vid_id}")
        if not args.dry_run:
            time.sleep(args.delay)

    print("[FB Sync] All done!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
