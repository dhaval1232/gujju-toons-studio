import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const revalidate = 300;

interface VideoItem {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  reach?: number;
  saves?: number;
  shares?: number;
  thumbnail?: string;
  publishedAt: string;
  url?: string;
}

interface StorySummary {
  file: string;
  title: string;
  youtubeTitle?: string;
  subtitle: string;
  durationSec?: number;
  linesCount: number;
}

function loadLocalStories(): StorySummary[] {
  const candidates = [
    path.resolve(process.cwd(), "..", "stories"),
    path.resolve(process.cwd(), "stories"),
  ];
  const storiesDir = candidates.find((p) => fs.existsSync(p));
  if (!storiesDir) return [];

  return fs
    .readdirSync(storiesDir)
    .filter((f) => f.endsWith(".json"))
    .map((file) => {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(storiesDir, file), "utf-8"));
        return {
          file,
          title: raw.title || file,
          youtubeTitle: raw.seo?.youtubeTitle || raw.title || file,
          subtitle: raw.subtitle || "Gujju Toons",
          durationSec: raw.totalDuration,
          linesCount: Array.isArray(raw.lines) ? raw.lines.length : Array.isArray(raw.scenes) ? raw.scenes.length : 0,
        };
      } catch {
        return { file, title: file, subtitle: "", linesCount: 0 };
      }
    });
}

async function fetchYouTubeData() {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const channelId = process.env.YOUTUBE_CHANNEL_ID?.trim();

  if (!apiKey || !channelId) {
    return {
      mode: "demo" as const,
      channelTitle: "Gujju Toons",
      subscribers: 0,
      totalViews: 0,
      videoCount: 0,
      recentVideos: [
        {
          id: "demo-1",
          title: "વિક્રમ અને વેતાળ: સાચો મિત્ર કોણ? | #Shorts",
          views: 1240,
          likes: 148,
          comments: 19,
          publishedAt: "2026-12-25",
        },
        {
          id: "demo-2",
          title: "અંબાજી મંદિર: માના દરબારમાં એક ચમત્કાર | #Shorts",
          views: 980,
          likes: 112,
          comments: 14,
          publishedAt: "2026-12-24",
        },
      ] as VideoItem[],
    };
  }

  try {
    const channelQuery = channelId.startsWith("@")
      ? `forHandle=${encodeURIComponent(channelId)}`
      : `id=${encodeURIComponent(channelId)}`;

    const chRes = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&${channelQuery}&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    const chJson = await chRes.json();
    if (!chRes.ok || chJson.error) {
      return {
        mode: "error" as const,
        error: chJson.error?.message || `YouTube API HTTP ${chRes.status}`,
        channelTitle: "Gujju Toons",
        subscribers: 0,
        totalViews: 0,
        videoCount: 0,
        recentVideos: [],
      };
    }

    const ch = chJson.items?.[0];
    if (!ch) {
      return {
        mode: "error" as const,
        error: `Channel not found for YOUTUBE_CHANNEL_ID=${channelId}`,
        channelTitle: "Gujju Toons",
        subscribers: 0,
        totalViews: 0,
        videoCount: 0,
        recentVideos: [],
      };
    }

    const uploadsPlaylistId = ch.contentDetails?.relatedPlaylists?.uploads;
    let ids: string[] = [];

    if (uploadsPlaylistId) {
      const plRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=10&key=${encodeURIComponent(apiKey)}`,
        { cache: "no-store" }
      );
      const plJson = await plRes.json();
      ids = (plJson.items || [])
        .map((i: { contentDetails?: { videoId?: string } }) => i.contentDetails?.videoId)
        .filter(Boolean);
    }

    let recentVideos: VideoItem[] = [];
    if (ids.length > 0) {
      const vidRes = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(",")}&key=${encodeURIComponent(apiKey)}`,
        { cache: "no-store" }
      );
      const vidJson = await vidRes.json();
      recentVideos = (vidJson.items || []).map((v: {
        id: string;
        snippet: { title: string; publishedAt: string };
        statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
      }) => ({
        id: v.id,
        title: v.snippet.title,
        views: Number(v.statistics.viewCount || 0),
        likes: Number(v.statistics.likeCount || 0),
        comments: Number(v.statistics.commentCount || 0),
        publishedAt: v.snippet.publishedAt.slice(0, 10),
        url: `https://youtube.com/shorts/${v.id}`,
      }));
    }

    const channelViews = Number(ch.statistics?.viewCount || 0);
    const sumRecentViews = recentVideos.reduce((sum, v) => sum + v.views, 0);

    return {
      mode: "live" as const,
      channelTitle: ch.snippet?.title || "Gujju Toons",
      subscribers: Number(ch.statistics?.subscriberCount || 0),
      totalViews: Math.max(channelViews, sumRecentViews),
      videoCount: Number(ch.statistics?.videoCount || 0),
      recentVideos,
    };
  } catch (err) {
    return {
      mode: "error" as const,
      error: err instanceof Error ? err.message : "YouTube API error",
      channelTitle: "Gujju Toons",
      subscribers: 0,
      totalViews: 0,
      videoCount: 0,
      recentVideos: [],
    };
  }
}

function loadLocalJsonConfig(fileName: string): Record<string, string> | null {
  const candidates = [
    path.resolve(process.cwd(), "..", "config", fileName),
    path.resolve(process.cwd(), "config", fileName),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as Record<string, string>;
  } catch {
    return null;
  }
}

async function fetchInstagramData() {
  const localCfg = loadLocalJsonConfig("instagram.json");
  const igUserId = process.env.IG_USER_ID?.trim() || localCfg?.ig_user_id;
  const token = process.env.IG_ACCESS_TOKEN?.trim() || localCfg?.access_token;

  if (!igUserId || !token) {
    return {
      mode: "demo" as const,
      username: "gujju.toons",
      followers: 0,
      mediaCount: 0,
      totalViews: 0,
      recentReels: [] as VideoItem[],
    };
  }

  try {
    const profileRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}?fields=username,followers_count,media_count&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 300 } }
    );
    const profile = await profileRes.json();
    if (!profileRes.ok || profile.error) {
      return {
        mode: "error" as const,
        error: profile.error?.message || `Instagram API HTTP ${profileRes.status}`,
        username: "gujju.toons",
        followers: 0,
        mediaCount: 0,
        totalViews: 0,
        recentReels: [],
      };
    }

    const mediaRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media?fields=id,caption,like_count,comments_count,timestamp,permalink,media_type,thumbnail_url&limit=10&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 300 } }
    );
    const mediaJson = await mediaRes.json();
    if (!mediaRes.ok || mediaJson.error) {
      return {
        mode: "error" as const,
        error: mediaJson.error?.message || `Instagram Media HTTP ${mediaRes.status}`,
        username: profile.username || "gujju.toons",
        followers: Number(profile.followers_count || 0),
        mediaCount: Number(profile.media_count || 0),
        totalViews: 0,
        recentReels: [],
      };
    }

    const rawMedia = (mediaJson.data || []) as Array<{
      id: string;
      caption?: string;
      like_count?: number;
      comments_count?: number;
      timestamp?: string;
      permalink?: string;
      thumbnail_url?: string;
    }>;

    const recentReels: VideoItem[] = await Promise.all(
      rawMedia.map(async (m) => {
        let views = 0;
        let reach = 0;
        let saves = 0;
        let shares = 0;
        try {
          const insRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(m.id)}/insights?metric=views,reach,saved,shares&access_token=${encodeURIComponent(token)}`,
            { next: { revalidate: 300 } }
          );
          if (insRes.ok) {
            const insJson = await insRes.json();
            for (const row of insJson.data || []) {
              const val = Number(row.values?.[0]?.value || 0);
              if (row.name === "views") views = val;
              else if (row.name === "reach") reach = val;
              else if (row.name === "saved") saves = val;
              else if (row.name === "shares") shares = val;
            }
          }
        } catch {
          // Ignore per-reel insight failures
        }
        return {
          id: m.id,
          title: (m.caption || "Gujju Toons Reel").split("\n")[0].slice(0, 70),
          views,
          likes: Number(m.like_count || 0),
          comments: Number(m.comments_count || 0),
          reach,
          saves,
          shares,
          thumbnail: m.thumbnail_url,
          publishedAt: (m.timestamp || "").slice(0, 10),
          url: m.permalink,
        };
      })
    );

    const totalViews = recentReels.reduce((s, r) => s + r.views, 0);

    return {
      mode: "live" as const,
      username: profile.username || "gujju.toons",
      followers: Number(profile.followers_count || 0),
      mediaCount: Number(profile.media_count || 0),
      totalViews,
      recentReels,
    };
  } catch (err) {
    return {
      mode: "error" as const,
      error: err instanceof Error ? err.message : "Instagram API error",
      username: "gujju.toons",
      followers: 0,
      mediaCount: 0,
      totalViews: 0,
      recentReels: [],
    };
  }
}

async function fetchFacebookData() {
  const localCfg = loadLocalJsonConfig("facebook.json");
  const pageId = process.env.FB_PAGE_ID?.trim() || localCfg?.page_id;
  const token = process.env.FB_ACCESS_TOKEN?.trim() || localCfg?.access_token;

  if (!pageId || !token) {
    return {
      mode: "demo" as const,
      pageName: "Gujju Toons",
      followers: 0,
      videoCount: 0,
      totalViews: 0,
      recentVideos: [] as VideoItem[],
    };
  }

  try {
    const profileRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}?fields=name,followers_count,fan_count&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 300 } }
    );
    const profile = await profileRes.json();
    if (!profileRes.ok || profile.error) {
      return {
        mode: "error" as const,
        error: profile.error?.message || `Facebook API HTTP ${profileRes.status}`,
        pageName: "Gujju Toons",
        followers: 0,
        videoCount: 0,
        totalViews: 0,
        recentVideos: [],
      };
    }

    const vidRes = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/videos?fields=id,title,description,created_time,permalink_url,picture,likes.summary(true),comments.summary(true)&limit=10&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 300 } }
    );
    const vidJson = await vidRes.json();
    if (!vidRes.ok || vidJson.error) {
      return {
        mode: "error" as const,
        error: vidJson.error?.message || `Facebook Videos HTTP ${vidRes.status}`,
        pageName: profile.name || "Gujju Toons",
        followers: Number(profile.followers_count ?? profile.fan_count ?? 0),
        videoCount: 0,
        totalViews: 0,
        recentVideos: [],
      };
    }

    const rawVideos = (vidJson.data || []) as Array<{
      id: string;
      title?: string;
      description?: string;
      created_time?: string;
      permalink_url?: string;
      picture?: string;
      likes?: { summary?: { total_count?: number } };
      comments?: { summary?: { total_count?: number } };
    }>;

    const recentVideos: VideoItem[] = await Promise.all(
      rawVideos.map(async (v) => {
        let views = 0;
        try {
          const insRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(v.id)}/video_insights?metric=fb_reels_total_plays,blue_reels_play_count,total_video_views&access_token=${encodeURIComponent(token)}`,
            { next: { revalidate: 300 } }
          );
          if (insRes.ok) {
            const insJson = await insRes.json();
            const rows = (insJson.data || []) as Array<{ name?: string; values?: Array<{ value?: number }> }>;
            const byName = new Map<string, number>();
            for (const row of rows) {
              const val = row.values?.[0]?.value;
              if (row.name && typeof val === "number") byName.set(row.name, val);
            }
            views =
              byName.get("fb_reels_total_plays") ??
              byName.get("blue_reels_play_count") ??
              byName.get("total_video_views") ??
              0;
          }
        } catch {
          // Ignore per-video insight failures
        }
        return {
          id: v.id,
          title: (v.title || v.description || "Gujju Toons Video").split("\n")[0].slice(0, 70),
          views,
          likes: Number(v.likes?.summary?.total_count || 0),
          comments: Number(v.comments?.summary?.total_count || 0),
          thumbnail: v.picture,
          publishedAt: (v.created_time || "").slice(0, 10),
          url: v.permalink_url ? `https://www.facebook.com${v.permalink_url}` : undefined,
        };
      })
    );

    const totalViews = recentVideos.reduce((s, v) => s + v.views, 0);

    return {
      mode: "live" as const,
      pageName: profile.name || "Gujju Toons",
      followers: Number(profile.followers_count ?? profile.fan_count ?? 0),
      videoCount: recentVideos.length,
      totalViews,
      recentVideos,
    };
  } catch (err) {
    return {
      mode: "error" as const,
      error: err instanceof Error ? err.message : "Facebook API error",
      pageName: "Gujju Toons",
      followers: 0,
      videoCount: 0,
      totalViews: 0,
      recentVideos: [],
    };
  }
}

export async function GET() {
  const [youtube, instagram, facebook, stories] = await Promise.all([
    fetchYouTubeData(),
    fetchInstagramData(),
    fetchFacebookData(),
    Promise.resolve(loadLocalStories()),
  ]);

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    youtube,
    instagram,
    facebook,
    stories,
  });
}
