import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getGitHubConfig() {
  const token = (process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "dhaval1232/gujju-toons-studio").trim();
  return { token, repo };
}

export async function POST(req: NextRequest) {
  const { token, repo } = getGitHubConfig();
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "GITHUB_PAT is not configured on Vercel." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const { spec, publishYoutube = false } = body as {
      spec: Record<string, unknown>;
      publishYoutube?: boolean;
    };

    if (!spec || !spec.id) {
      return NextResponse.json({ ok: false, error: "Missing StorySpec" }, { status: 400 });
    }

    const storyId = String(spec.id);
    const specB64 = Buffer.from(JSON.stringify(spec), "utf-8").toString("base64");

    const ghRes = await fetch(
      `https://api.github.com/repos/${repo}/actions/workflows/render_studio_video.yml/dispatches`,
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
            story_id: storyId,
            spec_b64: specB64,
            publish_youtube: publishYoutube ? "true" : "false",
          },
        }),
      }
    );

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return NextResponse.json(
        { ok: false, error: `GitHub Cloud Render dispatch failed (${ghRes.status}): ${errText}` },
        { status: ghRes.status }
      );
    }

    return NextResponse.json({
      ok: true,
      storyId,
      repo,
      expectedDownloadUrl: `https://github.com/${repo}/releases/download/studio-renders/${encodeURIComponent(storyId)}.mp4`,
      actionsUrl: `https://github.com/${repo}/actions/workflows/render_studio_video.yml`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { token, repo } = getGitHubConfig();
  const storyId = req.nextUrl.searchParams.get("storyId") || "";
  const listMode = req.nextUrl.searchParams.get("list") === "1";

  if (listMode) {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const relRes = await fetch(
      `https://api.github.com/repos/${repo}/releases/tags/studio-renders`,
      { headers, cache: "no-store" }
    );
    if (!relRes.ok) {
      return NextResponse.json({ ok: true, videos: [] });
    }
    const rel = await relRes.json();
    const videos = (rel.assets || [])
      .filter((a: { name?: string }) => (a.name || "").endsWith(".mp4"))
      .map((a: { name: string; browser_download_url: string; size: number; updated_at: string }) => ({
        name: a.name,
        url: a.browser_download_url,
        sizeMb: Number((a.size / (1024 * 1024)).toFixed(1)),
        updatedAt: a.updated_at,
      }));
    return NextResponse.json({ ok: true, videos });
  }

  if (!token) {
    return NextResponse.json({ ok: false, error: "GITHUB_PAT missing" }, { status: 500 });
  }

  const ghRes = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/render_studio_video.yml/runs?per_page=3`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    }
  );

  if (!ghRes.ok) {
    return NextResponse.json({ ok: false, error: `GitHub status check failed (${ghRes.status})` }, { status: 500 });
  }

  const json = await ghRes.json();
  const latest = json.workflow_runs?.[0];
  return NextResponse.json({
    ok: true,
    status: latest?.status || "unknown",
    conclusion: latest?.conclusion || null,
    htmlUrl: latest?.html_url || null,
    downloadUrl:
      latest?.conclusion === "success" && storyId
        ? `https://github.com/${repo}/releases/download/studio-renders/${encodeURIComponent(storyId)}.mp4`
        : null,
  });
}
