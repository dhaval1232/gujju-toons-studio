import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = (process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "dhaval1232/gujju-toons-studio").trim();
  if (!token) {
    return NextResponse.json({ ok: false, error: "GITHUB_PAT is not configured." }, { status: 500 });
  }

  try {
    const { videoName, title, platforms, forcePlatforms } = (await req.json()) as {
      videoName: string;
      title?: string;
      platforms?: string;
      forcePlatforms?: boolean;
    };
    if (!videoName) {
      return NextResponse.json({ ok: false, error: "Missing videoName" }, { status: 400 });
    }

    const ghRes = await fetch(
      `https://api.github.com/repos/${repo}/actions/workflows/publish_cloud_mp4.yml/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref: "main",
          inputs: {
            video_name: videoName,
            title: title || "",
            platforms: platforms || "all",
            force_platforms: forcePlatforms ? "true" : "false",
          },
        }),
      }
    );

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return NextResponse.json(
        { ok: false, error: `Publish dispatch failed (${ghRes.status}): ${errText}` },
        { status: ghRes.status }
      );
    }

    return NextResponse.json({ ok: true, videoName, platforms: platforms || "all" });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
