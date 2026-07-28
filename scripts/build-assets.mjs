// Asset pipeline: rasterizes every SVG in assets/svg/ to optimized PNGs in public/img/.
// Each SVG exports at its declared viewBox width (1x) and double (2x for retina).
// Run: npm run assets
import sharp from "sharp";
import { readdir, readFile, mkdir } from "node:fs/promises";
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

for (const file of files) {
  const name = path.basename(file, ".svg");
  const svg = await readFile(path.join(srcDir, file));

  const viewBox = svg.toString().match(/viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/);
  const width = viewBox ? Math.round(Number(viewBox[1])) : 512;

  for (const [suffix, scale] of [["", 1], ["@2x", 2]]) {
    const out = path.join(outDir, `${name}${suffix}.png`);
    await sharp(svg, { density: 72 * scale * 4 })
      .resize(width * scale)
      .png({ compressionLevel: 9, palette: true })
      .toFile(out);
  }
  console.log(`✓ ${name} → ${name}.png + ${name}@2x.png (${width}px base)`);
}

console.log(`\nDone: ${files.length} assets built into public/img/`);
