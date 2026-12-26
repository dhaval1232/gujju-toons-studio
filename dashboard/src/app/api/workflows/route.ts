import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const githubPat = process.env.GITHUB_PAT?.trim();
  const repo = process.env.GITHUB_REPO?.trim() || "dhaval1232/gujju-toons-studio";

  if (!githubPat) {
    return NextResponse.json({ configured: false, runs: [] });
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/actions/runs?per_page=5`,
      {
        headers: {
          Authorization: `Bearer ${githubPat}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) {
      return NextResponse.json({ configured: true, error: `GitHub HTTP ${res.status}`, runs: [] });
    }
    const json = await res.json();
    const runs = (json.workflow_runs || []).map((r: {
      id: number;
      name: string;
      status: string;
      conclusion: string | null;
      created_at: string;
      html_url: string;
    }) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      conclusion: r.conclusion,
      createdAt: r.created_at,
      url: r.html_url,
    }));
    return NextResponse.json({ configured: true, runs });
  } catch (err) {
    return NextResponse.json({
      configured: true,
      error: err instanceof Error ? err.message : "Failed to load workflows",
      runs: [],
    });
  }
}
