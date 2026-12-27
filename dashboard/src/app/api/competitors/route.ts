import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const handle = (req.nextUrl.searchParams.get("handle") || "").trim();

  if (!apiKey) {
    return NextResponse.json({ ok: false, error: "YOUTUBE_API_KEY is not configured." }, { status: 500 });
  }
  if (!handle) {
    return NextResponse.json({ ok: false, error: "Provide a YouTube @handle or Channel ID." }, { status: 400 });
  }

  try {
    const clean = handle.replace(/^https?:\/\/(www\.)?youtube\.com\//i, "").replace(/\/.*$/, "");
    const q = clean.startsWith("UC")
      ? `id=${encodeURIComponent(clean)}`
      : `forHandle=${encodeURIComponent(clean.startsWith("@") ? clean : `@${clean}`)}`;

    const chRes = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&${q}&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    const chJson = await chRes.json();
    const ch = chJson.items?.[0];
    if (!ch) {
      return NextResponse.json({ ok: false, error: `Channel not found for "${handle}"` }, { status: 404 });
    }

    const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
    let videos: Array<{
      id: string;
      title: string;
      views: number;
      likes: number;
      comments: number;
      publishedAt: string;
      tags: string[];
    }> = [];

    if (uploadsId) {
      const plRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=8&key=${encodeURIComponent(apiKey)}`,
        { cache: "no-store" }
      );
      const plJson = await plRes.json();
      const ids = (plJson.items || [])
        .map((i: { contentDetails?: { videoId?: string } }) => i.contentDetails?.videoId)
        .filter(Boolean);

      if (ids.length > 0) {
        const vRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(",")}&key=${encodeURIComponent(apiKey)}`,
          { cache: "no-store" }
        );
        const vJson = await vRes.json();
        videos = (vJson.items || []).map(
          (v: {
            id: string;
            snippet?: { title?: string; publishedAt?: string; tags?: string[] };
            statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
          }) => ({
            id: v.id,
            title: v.snippet?.title || "Untitled",
            views: Number(v.statistics?.viewCount || 0),
            likes: Number(v.statistics?.likeCount || 0),
            comments: Number(v.statistics?.commentCount || 0),
            publishedAt: (v.snippet?.publishedAt || "").slice(0, 10),
            tags: (v.snippet?.tags || []).slice(0, 8),
          })
        );
      }
    }

    return NextResponse.json({
      ok: true,
      channel: {
        title: ch.snippet?.title || clean,
        subscribers: Number(ch.statistics?.subscriberCount || 0),
        totalViews: Number(ch.statistics?.viewCount || 0),
        videoCount: Number(ch.statistics?.videoCount || 0),
      },
      videos,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
