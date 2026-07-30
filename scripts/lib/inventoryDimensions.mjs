const TABLE_ROW = /^\|\s*([a-z][a-z0-9-]*)\s*\|\s*(\d+)\s*×\s*(\d+)\s*\|/;

/** Parses assets/INVENTORY.md's tables into { [assetName]: { width, height } } from the "Size (1x)" column. */
export function parseInventoryDimensions(markdown) {
  const dimensions = {};
  for (const line of markdown.split("\n")) {
    const match = line.match(TABLE_ROW);
    if (!match) continue;
    const [, name, width, height] = match;
    dimensions[name] = { width: Number(width), height: Number(height) };
  }
  return dimensions;
}
