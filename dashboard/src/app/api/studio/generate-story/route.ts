import { NextResponse } from "next/server";
import { generateStorySpecTS } from "@/lib/storyGenerator";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const spec = generateStorySpecTS(body);
    return NextResponse.json({ ok: true, spec });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
