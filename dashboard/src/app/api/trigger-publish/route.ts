import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import {
  compareQueueItemsChronologically,
  isDueNow,
  type ScheduledQueueItem,
} from "@/lib/queue";

export const dynamic = "force-dynamic";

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

  let mode: "scheduled" | "force" =
    req.nextUrl.searchParams.get("mode") === "force" ? "force" : "scheduled";
  let videoName = req.nextUrl.searchParams.get("video_name") || "";
  let platforms = req.nextUrl.searchParams.get("platforms") || "all";

  if (req.method === "POST") {
    try {
      const body = await req.json();
      if (body?.mode === "force") mode = "force";
      if (body?.video_name) videoName = String(body.video_name);
      if (body?.platforms) platforms = String(body.platforms);
    } catch {
      // Allow empty POST
    }
  }

  // Strictly gate scheduled triggers against config/cloud_queue.json using parsed IST timestamps.
  // NEVER fall back to an old hardcoded story JSON when nothing is due.
  let selectedVideo: string | null = videoName || null;
  if (!selectedVideo) {
    const qRes = await fetch(`https://api.github.com/repos/${repo}/contents/config/cloud_queue.json`, {
      headers: {
        Authorization: `Bearer ${githubPat}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });
    if (!qRes.ok) {
      return NextResponse.json(
        { ok: false, error: `Failed to read cloud_queue.json (${qRes.status})` },
        { status: 502 }
      );
    }
    const qJson = await qRes.json();
    const decoded = Buffer.from(qJson.content || "", "base64").toString("utf-8");
    const parsed = JSON.parse(decoded) as { items?: Record<string, ScheduledQueueItem> };
    const allItems = Object.values(parsed.items || {});
    const eligible =
      mode === "force"
        ? allItems.filter((it) => it.status === "approved").sort(compareQueueItemsChronologically)
        : allItems.filter((it) => isDueNow(it)).sort(compareQueueItemsChronologically);

    if (eligible.length === 0) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "No approved video is due right now.",
        checkedAt: new Date().toISOString(),
        upcoming: allItems
          .filter((it) => it.status === "approved")
          .sort(compareQueueItemsChronologically)
          .map((it) => ({ videoName: it.videoName, scheduledFor: it.scheduledFor })),
      });
    }
    selectedVideo = eligible[0].videoName;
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
      body: JSON.stringify({
        ref: "main",
        inputs: {
          mode,
          video_name: selectedVideo,
          platforms,
        },
      }),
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
    mode,
    videoName: selectedVideo,
    platforms,
  });
}

export async function GET(req: NextRequest) {
  return handleTrigger(req);
}

export async function POST(req: NextRequest) {
  return handleTrigger(req);
}
