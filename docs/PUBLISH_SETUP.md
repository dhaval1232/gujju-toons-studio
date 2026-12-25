# Gujju Toons — Free Local Auto-Publish Setup Guide

તમારા Mac પરથી **100% Free** માં YouTube Shorts અને Instagram Reels પર auto-upload કરવા માટે ફક્ત એક જ વાર નીચેનું setup કરવું પડશે.

---

## 1. YouTube Shorts Setup (5 મિનિટ, 100% Free)

1. [Google Cloud Console](https://console.cloud.google.com/) ખોલો અને એક નવો Project બનાવો (`GujjuToons`).
2. **APIs & Services → Library** માં જઈને **YouTube Data API v3** search કરીને **Enable** કરો.
3. **APIs & Services → OAuth consent screen** માં **External** પસંદ કરો, App name (`GujjuToons`) આપો અને **Test users** માં તમારું YouTube Gmail add કરો.
4. **Credentials → Create Credentials → OAuth client ID → Desktop app** પસંદ કરો.
5. JSON file download કરીને અહીં save કરો:
   `/Users/nb/Personal/video-editor/config/youtube_client_secret.json`
6. પહેલીવાર `publish.py` ચલાવશો એટલે browser માં 1-click Google sign-in ખૂલશે, અને token `config/youtube_token.json` માં save થઈ જશે — પછી ક્યારેય login નહીં માંગે!

---

## 2. Instagram Reels Setup (Free, Business/Creator Account જરૂરી)

1. Instagram app માં `@GujjuToons` ને **Professional Account (Creator/Business)** માં switch કરો અને તમારા **Facebook Page** સાથે link કરો.
2. [Meta for Developers](https://developers.facebook.com/) પર App બનાવો (**Other → Business**).
3. **Graph API Explorer** માં નીચેની permissions સાથે Token generate કરો:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`
4. `GET /me/accounts` અને `GET /{page_id}?fields=instagram_business_account` થી તમારો `ig_user_id` મેળવો, અને Token ને **60-day Long-Lived Token** માં convert કરો.
5. `config/instagram.example.json` ની copy બનાવી `config/instagram.json` માં save કરો:
   ```json
   {
     "ig_user_id": "તમારો_IG_USER_ID",
     "access_token": "તમારો_LONG_LIVED_TOKEN"
   }
   ```

---

## 3. Video Upload કરવા માટે Command

```bash
# Dry-run test (upload કર્યા વગર check કરવા):
python3 scripts/run_pipeline.py --dry-run

# બંને (YouTube Shorts + Instagram Reels) પર Live Upload કરવા:
python3 scripts/run_pipeline.py --youtube --instagram
```
