import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_ROOT = path.resolve(__dirname, "..");

async function main() {
  const args = process.argv.slice(2);
  let outPath = path.resolve(ENGINE_ROOT, "..", "output", "jadui_kuvo_khedut_thumbnail.png");
  let titleText = "જાદુઈ કૂવો!";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out" && args[i + 1]) outPath = path.resolve(args[++i]);
    else if (args[i] === "--title" && args[i + 1]) titleText = args[++i];
  }

  const entryPoint = path.join(ENGINE_ROOT, "src", "index.ts");
  console.log("[Thumbnail] Bundling...");
  const bundleLocation = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });

  const inputProps = { titleText };
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "ThumbnailComposition",
    inputProps,
  });

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await renderStill({
    composition,
    serveUrl: bundleLocation,
    output: outPath,
    inputProps,
    frame: 0,
    imageFormat: "png",
  });
  console.log(`[Thumbnail] Saved: ${outPath}`);
}

main().catch((err) => {
  console.error("[Thumbnail] Failed:", err);
  process.exit(1);
});
