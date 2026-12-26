import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export async function POST(req: Request) {
  try {
    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "MP4 rendering requires Python, FFmpeg & Remotion on your local Mac Studio (http://localhost:3000). On Vercel you can generate & edit scenes, then run locally to render the MP4.",
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { spec, mode = "full", sceneId } = body as {
      spec: Record<string, unknown>;
      mode?: "full" | "audio" | "scene";
      sceneId?: string;
    };

    if (!spec || !spec.id) {
      return NextResponse.json({ ok: false, error: "Missing StorySpec" }, { status: 400 });
    }

    const repoRoot = path.resolve(process.cwd(), "..");
    const studioWork = path.join(repoRoot, "build", "studio_cache", String(spec.id));
    fs.mkdirSync(studioWork, { recursive: true });

    const specPath = path.join(studioWork, "input_spec.json");
    fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), "utf-8");

    const fileSuffix = mode === "scene" && sceneId ? `${spec.id}_${sceneId}.mp4` : `${spec.id}.mp4`;
    const outPath = path.join(repoRoot, "output", fileSuffix);

    const args = ["-m", "engine.run_studio", "--spec", specPath, "--out", outPath];
    if (mode === "audio") args.push("--audio-only");
    if (mode === "scene" && sceneId) args.push("--scene-id", sceneId);

    const { stdout, stderr } = await execFileAsync("python3", args, {
      cwd: repoRoot,
      env: { ...process.env, PYTHONPATH: repoRoot },
      timeout: 300_000,
      maxBuffer: 10 * 1024 * 1024,
    });

    return NextResponse.json({
      ok: true,
      mode,
      file: fileSuffix,
      downloadUrl: `/api/studio/download?file=${encodeURIComponent(fileSuffix)}`,
      log: stdout || stderr,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        ok: false,
        error: `${message} (Note: Video rendering requires local Mac Studio with Python, FFmpeg & Remotion.)`,
      },
      { status: 500 }
    );
  }
}
