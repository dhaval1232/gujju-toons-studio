import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function handleTrigger(req: NextRequest) {
  const githubPat = process.env.GITHUB_PAT?.trim();
  const repo = process.env.GITHUB_REPO?.trim() || "dhaval1232/gujju-toons-studio";
  const cronSecret = process.env.CRON_SECRET?.trim();

  // Optional protection for Vercel Cron / external calls
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  if (!githubPat) {
    return NextResponse.json(
      {
        error: "GITHUB_PAT is not configured in Vercel Environment Variables.",
        hint: "Add a GitHub Personal Access Token (workflow scope) as GITHUB_PAT in Vercel.",
      },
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
      // Allow empty POST body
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
      body: JSON.stringify({
        ref: "main",
        inputs: { story, target },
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
