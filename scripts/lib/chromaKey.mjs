/**
 * Naive background removal for a "plain solid background" generation: samples
 * the top-left pixel as the background color, then zeroes alpha on every
 * pixel within `threshold` Euclidean RGB distance of it. Mutates and returns
 * the input buffer in place.
 */
export function chromaKeyToTransparent(rgba, { width, height, channels }, threshold) {
  if (channels !== 4) {
    throw new Error(`error: chromaKeyToTransparent requires an RGBA (4-channel) buffer, got ${channels}`);
  }

  const [bgR, bgG, bgB] = rgba;
  const pixelCount = width * height;
  for (let i = 0; i < pixelCount; i += 1) {
    const offset = i * 4;
    const dr = rgba[offset] - bgR;
    const dg = rgba[offset + 1] - bgG;
    const db = rgba[offset + 2] - bgB;
    const distance = Math.sqrt(dr * dr + dg * dg + db * db);
    if (distance <= threshold) {
      rgba[offset + 3] = 0;
    }
  }
  return rgba;
}
