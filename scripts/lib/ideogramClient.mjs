const GENERATE_URL = "https://api.ideogram.ai/v1/ideogram-v3/generate";

/**
 * Requests one image from Ideogram v3, returning the generated image's
 * (temporary) URL. `styleReferenceImages`, when given, are attached as
 * `style_reference_images` so the result matches their look (Ideogram has no
 * way to reuse a previous generation's exact style otherwise — the response
 * doesn't echo back style codes).
 */
export async function requestGeneration(
  { prompt, aspectRatio, apiKey, styleReferenceImages = [] },
  fetchImpl = fetch,
) {
  const body = new FormData();
  body.set("prompt", prompt);
  body.set("aspect_ratio", aspectRatio);
  for (const buf of styleReferenceImages) {
    body.append("style_reference_images", new Blob([buf], { type: "image/png" }), "style-reference.png");
  }

  const response = await fetchImpl(GENERATE_URL, {
    method: "POST",
    headers: { "Api-Key": apiKey },
    body,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`error: Ideogram generate request failed (${response.status}): ${detail}`);
  }

  const json = await response.json();
  const url = json?.data?.[0]?.url;
  if (!url) {
    throw new Error("error: Ideogram response had no image url");
  }
  return url;
}

/** Downloads image bytes from a (short-lived) Ideogram result URL into a Buffer. */
export async function downloadImage(url, fetchImpl = fetch) {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`error: failed to download generated image (${response.status})`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** Generates one image end-to-end: request generation, then download the result bytes. */
export async function generateImage(
  { prompt, aspectRatio, apiKey, styleReferenceImages = [] },
  fetchImpl = fetch,
) {
  const url = await requestGeneration({ prompt, aspectRatio, apiKey, styleReferenceImages }, fetchImpl);
  return downloadImage(url, fetchImpl);
}
