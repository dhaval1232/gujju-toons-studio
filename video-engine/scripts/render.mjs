import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_ROOT = path.resolve(__dirname, "..");

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--spec" && args[i + 1]) out.spec = args[++i];
    else if (args[i] === "--out" && args[i + 1]) out.out = args[++i];
    else if (args[i] === "--scene" && args[i + 1]) out.scene = args[++i];
  }
  return out;
}

async function main() {
  const { spec: specPath, out: outPath, scene: onlySceneId } = parseArgs();
  if (!specPath || !outPath) {
    console.error("Usage: node scripts/render.mjs --spec <story.json> --out <output.mp4> [--scene scene_1]");
    process.exit(1);
  }

  const spec = JSON.parse(fs.readFileSync(specPath, "utf-8"));
  const entryPoint = path.join(ENGINE_ROOT, "src", "index.ts");

  console.log("[Remotion] Bundling studio composition...");
  const bundleLocation = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const inputProps = { spec, onlySceneId: onlySceneId || null };
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "StoryComposition",
    inputProps,
  });

  console.log(
    `[Remotion] Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames) -> ${outPath}`
  );

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    audioCodec: "aac",
    outputLocation: path.resolve(outPath),
    inputProps,
    crf: 18,
    pixelFormat: "yuv420p",
    concurrency: 4,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct % 10 === 0) process.stdout.write(`\r[Remotion] Progress: ${pct}%`);
    },
  });

  console.log(`\n[Remotion] Render complete: ${outPath}`);
}

main().catch((err) => {
  console.error("[Remotion] Render failed:", err);
  process.exit(1);
});
