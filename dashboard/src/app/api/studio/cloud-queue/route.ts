import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface QueueItem {
  videoName: string;
  title: string;
  status: "pending" | "approved" | "rejected" | "published";
  updatedAt: string;
  scheduledFor?: string;
  category?: string;
  topic?: string;
  downloadUrl?: string;
}

interface QueueDoc {
  items: Record<string, QueueItem>;
}

function getGh() {
  const token = (process.env.GITHUB_PAT || process.env.GITHUB_TOKEN || "").trim();
  const repo = (process.env.GITHUB_REPO || "dhaval1232/gujju-toons-studio").trim();
  return { token, repo };
}

async function readQueueFromGitHub(token: string, repo: string): Promise<{ doc: QueueDoc; sha?: string }> {
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/config/cloud_queue.json`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    return { doc: { items: {} } };
  }
  const json = await res.json();
  const decoded = Buffer.from(json.content || "", "base64").toString("utf-8");
  try {
    return { doc: JSON.parse(decoded) as QueueDoc, sha: json.sha };
  } catch {
    return { doc: { items: {} }, sha: json.sha };
  }
}

async function writeQueueToGitHub(token: string, repo: string, doc: QueueDoc, sha?: string, msg = "chore: update cloud video queue") {
  const content = Buffer.from(JSON.stringify(doc, null, 2), "utf-8").toString("base64");
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/config/cloud_queue.json`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: msg,
      content,
      branch: "main",
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update queue (${res.status}): ${await res.text()}`);
  }
}

async function deleteReleaseAsset(token: string, repo: string, videoName: string) {
  const relRes = await fetch(`https://api.github.com/repos/${repo}/releases/tags/studio-renders`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
  });
  if (!relRes.ok) return;
  const rel = await relRes.json();
  const asset = (rel.assets || []).find((a: { name: string }) => a.name === videoName);
  if (!asset) return;
  await fetch(`https://api.github.com/repos/${repo}/releases/assets/${asset.id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
}

export async function GET() {
  const { token, repo } = getGh();
  if (!token) return NextResponse.json({ ok: true, items: {} });
  const { doc } = await readQueueFromGitHub(token, repo);
  const enriched: Record<string, QueueItem> = {};
  for (const [k, item] of Object.entries(doc.items || {})) {
    enriched[k] = {
      ...item,
      downloadUrl:
        item.downloadUrl ||
        `https://github.com/${repo}/releases/download/studio-renders/${encodeURIComponent(item.videoName)}`,
    };
  }
  return NextResponse.json({ ok: true, items: enriched });
}

export async function POST(req: NextRequest) {
  const { token, repo } = getGh();
  if (!token) {
    return NextResponse.json({ ok: false, error: "GITHUB_PAT is missing" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const { action, videoName, title, scheduledFor, category, topic, spec } = body as {
      action: "approve" | "reject" | "regenerate" | "remove";
      videoName: string;
      title?: string;
      scheduledFor?: string;
      category?: string;
      topic?: string;
      spec?: Record<string, unknown>;
    };

    if (!videoName) {
      return NextResponse.json({ ok: false, error: "Missing videoName" }, { status: 400 });
    }

    const { doc, sha } = await readQueueFromGitHub(token, repo);
    const items = { ...(doc.items || {}) };

    if (action === "approve") {
      const existing = items[videoName];
      items[videoName] = {
        videoName,
        title: title || existing?.title || videoName.replace(/\.mp4$/i, ""),
        status: "approved",
        updatedAt: new Date().toISOString(),
        ...(scheduledFor || existing?.scheduledFor ? { scheduledFor: scheduledFor || existing?.scheduledFor } : {}),
        ...(category || existing?.category ? { category: category || existing?.category } : {}),
        ...(topic || existing?.topic ? { topic: topic || existing?.topic } : {}),
      };
      await writeQueueToGitHub(token, repo, { items }, sha, `queue: approve ${videoName}`);
      return NextResponse.json({ ok: true, status: "approved", items });
    }

    if (action === "remove") {
      delete items[videoName];
      await writeQueueToGitHub(token, repo, { items }, sha, `queue: remove ${videoName}`);
      return NextResponse.json({ ok: true, status: "removed", items });
    }

    if (action === "reject") {
      items[videoName] = {
        videoName,
        title: title || videoName.replace(/\.mp4$/i, ""),
        status: "rejected",
        updatedAt: new Date().toISOString(),
      };
      await writeQueueToGitHub(token, repo, { items }, sha, `queue: reject ${videoName}`);
      return NextResponse.json({ ok: true, status: "rejected", items });
    }

    if (action === "regenerate") {
      await deleteReleaseAsset(token, repo, videoName);
      delete items[videoName];
      await writeQueueToGitHub(token, repo, { items }, sha, `queue: delete & regenerate ${videoName}`);

      // Dispatch fresh Cloud Render if spec is available
      let dispatched = false;
      if (spec && spec.id) {
        const newId = `story_${Math.random().toString(36).slice(2, 10)}`;
        const nextSpec = { ...spec, id: newId };
        const specB64 = Buffer.from(JSON.stringify(nextSpec), "utf-8").toString("base64");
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
              inputs: { story_id: newId, spec_b64: specB64, publish_youtube: "false" },
            }),
          }
        );
        dispatched = ghRes.ok;
      }

      return NextResponse.json({ ok: true, status: "regenerated", dispatched, items });
    }

    return NextResponse.json({ ok: false, error: "Invalid action" }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
