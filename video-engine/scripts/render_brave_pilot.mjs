import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_ROOT = path.resolve(__dirname, "..");
const ROOT = path.resolve(ENGINE_ROOT, "..");

const SPEC_PATH = path.join(ROOT, "build", "studio_cache", "gujarat_bahadur_pilot", "story_spec_ready.json");
const OUT_MP4 = path.join(ROOT, "output", "gujarat_bahadur_pilot.mp4");
const OUT_YT = path.join(ROOT, "output", "gujarat_bahadur_pilot_yt_thumbnail.png");
const OUT_IG = path.join(ROOT, "output", "gujarat_bahadur_pilot_ig_cover.png");

async function main() {
  const spec = JSON.parse(fs.readFileSync(SPEC_PATH, "utf-8"));
  const entryPoint = path.join(ENGINE_ROOT, "src", "index.ts");

  console.log("[BravePilot] Bundling Remotion compositions...");
  const serveUrl = await bundle({ entryPoint, webpackOverride: (c) => c });

  // 1. Render YouTube Shorts Thumbnail
  const ytComp = await selectComposition({ serveUrl, id: "BravePilotThumbnail", inputProps: { variant: "youtube" } });
  await renderStill({ composition: ytComp, serveUrl, output: OUT_YT, inputProps: { variant: "youtube" }, frame: 0, imageFormat: "png" });
  console.log(`[BravePilot] Saved YouTube thumbnail: ${OUT_YT}`);

  // 2. Render Instagram Reels Cover
  const igComp = await selectComposition({ serveUrl, id: "BravePilotThumbnail", inputProps: { variant: "instagram" } });
  await renderStill({ composition: igComp, serveUrl, output: OUT_IG, inputProps: { variant: "instagram" }, frame: 0, imageFormat: "png" });
  console.log(`[BravePilot] Saved Instagram cover: ${OUT_IG}`);

  // 3. Render Main 1080x1920 MP4
  const inputProps = { spec };
  const videoComp = await selectComposition({ serveUrl, id: "BravePilotComposition", inputProps });
  console.log(`[BravePilot] Rendering ${videoComp.width}x${videoComp.height} @ ${videoComp.fps}fps (${videoComp.durationInFrames} frames) -> ${OUT_MP4}`);
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
  await renderMedia({
    composition: videoComp,
    serveUrl,
    codec: "h264",
    audioCodec: "aac",
    outputLocation: OUT_MP4,
    inputProps,
    crf: 18,
    pixelFormat: "yuv420p",
    concurrency: 4,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct % 10 === 0) process.stdout.write(`\r[BravePilot] Progress: ${pct}%`);
    },
  });
  console.log(`\n[BravePilot] Render complete: ${OUT_MP4}`);
}

main().catch((err) => {
  console.error("[BravePilot] Failed:", err);
  process.exit(1);
});
