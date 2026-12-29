import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

function getStoryTitles(storyRelPath: string): string[] {
  const fileName = path.basename(storyRelPath);
  const candidates = [
    path.resolve(process.cwd(), "..", "stories", fileName),
    path.resolve(process.cwd(), "stories", fileName),
  ];
  const full = candidates.find((p) => fs.existsSync(p));
  if (!full) return [fileName];
  try {
    const raw = JSON.parse(fs.readFileSync(full, "utf-8"));
    return [raw.seo?.youtubeTitle, raw.title].filter(Boolean);
  } catch {
    return [fileName];
  }
}

async function isAlreadyOnYouTube(titles: string[]): Promise<boolean> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const channelId = process.env.YOUTUBE_CHANNEL_ID?.trim();
  if (!apiKey || !channelId || titles.length === 0) return false;

  try {
    const q = channelId.startsWith("@")
      ? `forHandle=${encodeURIComponent(channelId)}`
      : `id=${encodeURIComponent(channelId)}`;
    const chRes = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&${q}&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    const chJson = await chRes.json();
    const uploadsId = chJson.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) return false;

    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${encodeURIComponent(uploadsId)}&maxResults=25&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    const plJson = await plRes.json();
    return (plJson.items || []).some((item: { snippet?: { title?: string } }) => {
      const ytTitle = item.snippet?.title || "";
      return titles.some((t) => ytTitle.includes(t.replace(/[|•#]/g, " ").trim().slice(0, 16)));
    });
  } catch {
    return false;
  }
}

async function handleTrigger(req: NextRequest) {
  const githubPat = process.env.GITHUB_PAT?.trim();
  const repo = process.env.GITHUB_REPO?.trim() || "dhaval1232/gujju-toons-studio";
  const cronSecret = process.env.CRON_SECRET?.trim();

  const sessionToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const hasValidSession = await verifySessionToken(sessionToken);

  if (!hasValidSession) {
    const authHeader = req.headers.get("authorization");
    if (cronSecret) {
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    } else {
      const isVercelCron =
        req.headers.get("x-vercel-cron") === "1" ||
        (req.headers.get("user-agent") || "").startsWith("vercel-cron/");
      if (!isVercelCron) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }
  }

  if (!githubPat) {
    return NextResponse.json(
      { error: "GITHUB_PAT is not configured in Vercel Environment Variables." },
      { status: 400 }
    );
  }

  let story = req.nextUrl.searchParams.get("story") || "stories/vikram_betal_part2.json";
  let target = req.nextUrl.searchParams.get("target") || "youtube";

  if (req.method === "POST") {
    try {
      const body = await req.json();
      if (body?.story) story = body.story;
      if (body?.target) target = body.target;
    } catch {
      // Allow empty POST
    }
  }

  // Queue-first check: if there is an approved/scheduled video in config/cloud_queue.json,
  // dispatch publish_video.yml immediately without letting the fallback story duplicate-check block it.
  let hasApprovedQueueItem = false;
  try {
    const qRes = await fetch(`https://api.github.com/repos/${repo}/contents/config/cloud_queue.json`, {
      headers: {
        Authorization: `Bearer ${githubPat}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });
    if (qRes.ok) {
      const qJson = await qRes.json();
      const decoded = Buffer.from(qJson.content || "", "base64").toString("utf-8");
      const parsed = JSON.parse(decoded) as { items?: Record<string, { status?: string }> };
      hasApprovedQueueItem = Object.values(parsed.items || {}).some((it) => it.status === "approved");
    }
  } catch {
    // Fallback to normal story check if queue read fails
  }

  // Prevent duplicate YouTube uploads only when falling back to a story JSON (no queued MP4)
  if (!hasApprovedQueueItem && target === "youtube") {
    const titles = getStoryTitles(story);
    const exists = await isAlreadyOnYouTube(titles);
    if (exists) {
      return NextResponse.json(
        { ok: false, skipped: true, error: `"${titles[0]}" પહેલેથી YouTube પર Public છે — ફરી upload નહીં થાય.` },
        { status: 409 }
      );
    }
  }

  const ghRes = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/publish_video.yml/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${githubPat}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "main", inputs: { story, target } }),
    }
  );

  if (!ghRes.ok) {
    const errText = await ghRes.text();
    return NextResponse.json(
      { error: `GitHub dispatch failed (${ghRes.status})`, details: errText },
      { status: ghRes.status }
    );
  }

  return NextResponse.json({
    ok: true,
    triggeredAt: new Date().toISOString(),
    repo,
    story,
    target,
  });
}

export async function GET(req: NextRequest) {
  return handleTrigger(req);
}

export async function POST(req: NextRequest) {
  return handleTrigger(req);
}
