// Generates game art via the Ideogram API from the prompts in
// assets/ASSET_PROMPTS.md and drops the results straight into public/img/,
// using the same @2x naming convention as scripts/build-assets.mjs.
//
// Usage:
//   node scripts/generate-assets.mjs                       # every prompt in the pack
//   node scripts/generate-assets.mjs island-harbor-bg ...   # only the named assets
//   node scripts/generate-assets.mjs --ref=some.png a b     # pin a's/b's look to some.png
//
// The shared style block in ASSET_PROMPTS.md keeps prompts textually
// consistent, but Ideogram still generates each call independently, so
// palette/linework can drift between assets (see e.g. island-thumb-harbor
// vs. island-thumb-reef). To lock a run together: pass --ref=<path> to pin
// every asset in the run to an existing image's style, or generate 2+ assets
// in one invocation with no --ref and the first result is automatically
// used as the style anchor for the rest of that run.
import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nearestAspectRatio } from "./lib/aspectRatio.mjs";
import { parseAssetPrompts } from "./lib/assetPrompts.mjs";
import { chromaKeyToTransparent } from "./lib/chromaKey.mjs";
import { generateImage } from "./lib/ideogramClient.mjs";
import { parseInventoryDimensions } from "./lib/inventoryDimensions.mjs";
import { resolveTargets } from "./lib/resolveTargets.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "public", "img");

// Full-bleed scene backdrops render opaque and full-frame (see
// IslandBackdrop.tsx) — they get no background removal. Everything else is a
// sprite meant to composite over other art, so its "plain solid background"
// (see assets/ASSET_PROMPTS.md's style block) gets chroma-keyed to transparent.
const isBackdrop = (name) => name.endsWith("-bg");

// Matches assets/ASSET_PROMPTS.md's style block instruction to generate
// against a plain solid background — how close an RGB value must be to the
// sampled corner color to count as background.
const CHROMA_KEY_THRESHOLD = 32;

try {
  process.loadEnvFile(path.join(root, ".env"));
} catch (err) {
  if (err.code !== "ENOENT") throw err;
}

const apiKey = process.env.IDEOGRAM_API_KEY;
if (!apiKey) {
  console.error("error: IDEOGRAM_API_KEY is not set (expected in .env or the environment)");
  process.exit(1);
}

const [promptsMd, inventoryMd] = await Promise.all([
  readFile(path.join(root, "assets", "ASSET_PROMPTS.md"), "utf8"),
  readFile(path.join(root, "assets", "INVENTORY.md"), "utf8"),
]);

const { prompts } = parseAssetPrompts(promptsMd);
const dimensions = parseInventoryDimensions(inventoryMd);

const cliArgs = process.argv.slice(2);
const refFlagIndex = cliArgs.findIndex((arg) => arg === "--ref" || arg.startsWith("--ref="));
let refPath;
if (refFlagIndex !== -1) {
  const inlineValue = cliArgs[refFlagIndex].split("=")[1];
  refPath = inlineValue ?? cliArgs[refFlagIndex + 1];
  if (!refPath) {
    console.error("error: --ref requires a path, e.g. --ref=public/img/island-thumb-harbor.png");
    process.exit(1);
  }
  cliArgs.splice(refFlagIndex, inlineValue ? 1 : 2);
}

let targets;
try {
  targets = resolveTargets(cliArgs, Object.keys(prompts));
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// Images every generation in this run should be visually anchored to. Seeded
// from --ref if given; otherwise the first generated image in a multi-asset
// run seeds it for the rest (see usage note above).
let styleReferenceImages = refPath ? [await readFile(path.resolve(refPath))] : [];
if (refPath) console.log(`→ pinning style to ${refPath} for this run`);

await mkdir(outDir, { recursive: true });

const missingDimensions = targets.filter((name) => !dimensions[name]);
if (missingDimensions.length > 0) {
  console.error(
    `error: no assets/INVENTORY.md size entry for: ${missingDimensions.join(", ")}`,
  );
  process.exit(1);
}

for (const name of targets) {
  const { width, height } = dimensions[name];

  const aspectRatio = nearestAspectRatio(width, height);
  console.log(`→ generating ${name} (${aspectRatio})...`);
  const image = await generateImage({ prompt: prompts[name], aspectRatio, apiKey, styleReferenceImages });

  if (styleReferenceImages.length === 0 && targets.length > 1) {
    styleReferenceImages = [image];
    console.log(`  (locking the rest of this run's style to ${name})`);
  }

  const {
    data: raw,
    info: { width: rawWidth, height: rawHeight, channels: rawChannels },
  } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rawInfo = { width: rawWidth, height: rawHeight, channels: rawChannels };
  const pixels = isBackdrop(name) ? raw : chromaKeyToTransparent(raw, rawInfo, CHROMA_KEY_THRESHOLD);
  const decoded = sharp(pixels, { raw: rawInfo });

  const variants = [["", 1], ["@2x", 2]];
  for (const [suffix, scale] of variants) {
    await decoded
      .clone()
      .resize(width * scale, height * scale, { fit: "cover" })
      .png({ compressionLevel: 9, palette: true })
      .toFile(path.join(outDir, `${name}${suffix}.png`));
  }
  console.log(`✓ ${name} → ${name}.png + ${name}@2x.png`);
}

console.log(`\nDone: ${targets.length} asset${targets.length === 1 ? "" : "s"} generated into public/img/`);
