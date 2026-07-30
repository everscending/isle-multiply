// Aspect ratios accepted by Ideogram v3's `aspect_ratio` request field.
const SUPPORTED_ASPECT_RATIOS = [
  [1, 3],
  [3, 1],
  [1, 2],
  [2, 1],
  [9, 16],
  [16, 9],
  [10, 16],
  [16, 10],
  [2, 3],
  [3, 2],
  [3, 4],
  [4, 3],
  [4, 5],
  [5, 4],
  [1, 1],
];

/** Closest Ideogram-supported aspect_ratio string for arbitrary target pixel dimensions. */
export function nearestAspectRatio(width, height) {
  if (width <= 0 || height <= 0) {
    throw new Error(`error: dimensions must be positive, got ${width}x${height}`);
  }
  const targetLogRatio = Math.log(width / height);

  let best = SUPPORTED_ASPECT_RATIOS[0];
  let bestDistance = Infinity;
  for (const [w, h] of SUPPORTED_ASPECT_RATIOS) {
    const distance = Math.abs(Math.log(w / h) - targetLogRatio);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = [w, h];
    }
  }
  return `${best[0]}x${best[1]}`;
}
