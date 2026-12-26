import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const repoRoot = path.resolve(process.cwd(), "..");

    const pyCode = `
import json, sys
from engine.story_generator import generate_story_spec
payload = json.loads(sys.stdin.read())
spec = generate_story_spec(
    title=payload.get("title", "ગુજરાતી વાર્તા"),
    topic=payload.get("topic", ""),
    script=payload.get("script", ""),
    category=payload.get("category", "devotional"),
    target_duration_sec=int(payload.get("duration", 60)),
    selected_characters=payload.get("characters") or None,
    aspect_ratio=payload.get("aspectRatio", "9:16"),
    fps=int(payload.get("fps", 30)),
    voice_id=payload.get("voiceId", "gu-IN-NiranjanNeural"),
    voice_speed=payload.get("voiceSpeed", "+22%"),
    include_outro=bool(payload.get("includeOutro", True)),
    show_corner_logo=bool(payload.get("showCornerLogo", True)),
    subtitle_config=payload.get("subtitles") or None,
)
print(json.dumps(spec, ensure_ascii=False))
`;

    const { stdout } = await execFileAsync("python3", ["-c", pyCode], {
      cwd: repoRoot,
      env: { ...process.env, PYTHONPATH: repoRoot },
      maxBuffer: 10 * 1024 * 1024,
      ...( { input: JSON.stringify(body) } as Record<string, unknown> ),
    });

    const spec = JSON.parse(stdout);
    return NextResponse.json({ ok: true, spec });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
