import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function getGitHubConfig() {
  const token = (process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "dhaval1232/gujju-toons-studio").trim();
  return { token, repo };
}

export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error: "Cloud video rendering is disabled. Render locally on Mac and schedule with scripts/schedule_local_video.py.",
    },
    { status: 410 }
  );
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
