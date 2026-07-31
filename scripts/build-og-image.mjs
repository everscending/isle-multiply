// Composites the boat-player sprite onto a 1200x630 on-brand card for the
// og:image / twitter:image link-preview meta tags (ticket #38). boat-player
// is a transparent-background sprite sized for in-game use, not a preview
// image, so it can't be linked directly — most unfurlers flatten transparency
// to white or black, which reads as a rendering bug rather than a card.
// Run: node scripts/build-og-image.mjs
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const boatPath = path.join(root, "public", "img", "boat-player@2x.png");
const outPath = path.join(root, "public", "img", "og-preview.png");

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630;
const SEA_1 = { r: 0x17, g: 0xb3, b: 0xd1 }; // --sea-1 from src/styles/tokens.css

const boat = sharp(boatPath);
const { width: boatWidth, height: boatHeight } = await boat.metadata();

// Scale the boat up to dominate the card while leaving a visible margin.
const targetWidth = Math.round(CARD_WIDTH * 0.55);
const scale = targetWidth / boatWidth;
const resizedBoat = await boat
  .resize(targetWidth, Math.round(boatHeight * scale))
  .toBuffer();
const resizedMeta = await sharp(resizedBoat).metadata();

await sharp({
  create: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    channels: 3,
    background: SEA_1,
  },
})
  .composite([
    {
      input: resizedBoat,
      left: Math.round((CARD_WIDTH - resizedMeta.width) / 2),
      top: Math.round((CARD_HEIGHT - resizedMeta.height) / 2),
    },
  ])
  .png({ compressionLevel: 9 })
  .toFile(outPath);

console.log(`✓ og-preview.png (${CARD_WIDTH}x${CARD_HEIGHT}) written to public/img/`);
