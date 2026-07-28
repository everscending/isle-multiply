// Asset pipeline: rasterizes every SVG in assets/svg/ to optimized PNGs in public/img/.
// Each SVG exports at its declared viewBox width (1x) and double (2x for retina).
// Run: npm run assets
import sharp from "sharp";
import { readdir, readFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "assets", "svg");
const outDir = path.join(root, "public", "img");

await mkdir(outDir, { recursive: true });

const files = (await readdir(srcDir)).filter((f) => f.endsWith(".svg"));
if (files.length === 0) {
  console.log("No SVGs found in assets/svg/");
  process.exit(0);
}

// Skip work when every output is already newer than its source. This runs on
// `npm run dev` too (see the predev hook), so it has to stay near-free once the
// inventory grows to ~45 assets.
async function isFresh(srcPath, outPaths) {
  try {
    const src = await stat(srcPath);
    for (const out of outPaths) {
      if ((await stat(out)).mtimeMs < src.mtimeMs) return false;
    }
    return true;
  } catch {
    return false; // an output is missing — rebuild
  }
}

let built = 0;
for (const file of files) {
  const name = path.basename(file, ".svg");
  const srcPath = path.join(srcDir, file);
  const variants = [["", 1], ["@2x", 2]];

  if (await isFresh(srcPath, variants.map(([s]) => path.join(outDir, `${name}${s}.png`)))) {
    continue;
  }

  const svg = await readFile(srcPath);

  const viewBox = svg.toString().match(/viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/);
  const width = viewBox ? Math.round(Number(viewBox[1])) : 512;

  built += 1;
  for (const [suffix, scale] of variants) {
    const out = path.join(outDir, `${name}${suffix}.png`);
    await sharp(svg, { density: 72 * scale * 4 })
      .resize(width * scale)
      .png({ compressionLevel: 9, palette: true })
      .toFile(out);
  }
  console.log(`✓ ${name} → ${name}.png + ${name}@2x.png (${width}px base)`);
}

console.log(
  built === 0
    ? `Assets up to date (${files.length} sources).`
    : `\nDone: ${built} of ${files.length} assets rebuilt into public/img/`,
);
