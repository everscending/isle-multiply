import { describe, expect, it, vi } from "vitest";
import { downloadImage, generateImage, requestGeneration } from "./ideogramClient.mjs";

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

describe("requestGeneration", () => {
  it("POSTs multipart form data with the prompt, aspect ratio, and Api-Key header", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ data: [{ url: "https://ideogram.ai/generated/abc.png" }] }),
    );

    const url = await requestGeneration(
      { prompt: "a cheeky parrot", aspectRatio: "16x10", apiKey: "secret-key" },
      fetchImpl,
    );

    expect(url).toBe("https://ideogram.ai/generated/abc.png");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [calledUrl, options] = fetchImpl.mock.calls[0];
    expect(calledUrl).toBe("https://api.ideogram.ai/v1/ideogram-v3/generate");
    expect(options.method).toBe("POST");
    expect(options.headers["Api-Key"]).toBe("secret-key");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("prompt")).toBe("a cheeky parrot");
    expect(options.body.get("aspect_ratio")).toBe("16x10");
  });

  it("attaches styleReferenceImages as style_reference_images parts", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ data: [{ url: "https://ideogram.ai/generated/abc.png" }] }),
    );

    await requestGeneration(
      {
        prompt: "a cheeky parrot",
        aspectRatio: "16x10",
        apiKey: "secret-key",
        styleReferenceImages: [Buffer.from([1, 2, 3]), Buffer.from([4, 5, 6])],
      },
      fetchImpl,
    );

    const [, options] = fetchImpl.mock.calls[0];
    const refs = options.body.getAll("style_reference_images");
    expect(refs).toHaveLength(2);
    expect(refs[0]).toBeInstanceOf(Blob);
  });

  it("throws with the status code when the request fails", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error: "bad request" }, { ok: false, status: 422 }));

    await expect(
      requestGeneration({ prompt: "x", aspectRatio: "1x1", apiKey: "k" }, fetchImpl),
    ).rejects.toThrow(/422/);
  });

  it("throws when the response has no image url", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [] }));

    await expect(
      requestGeneration({ prompt: "x", aspectRatio: "1x1", apiKey: "k" }, fetchImpl),
    ).rejects.toThrow(/no image url/);
  });
});

describe("downloadImage", () => {
  it("returns the fetched bytes as a Buffer", async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => bytes.buffer,
    }));

    const buffer = await downloadImage("https://ideogram.ai/generated/abc.png", fetchImpl);

    expect(buffer).toBeInstanceOf(Buffer);
    expect([...buffer]).toEqual([1, 2, 3, 4]);
  });

  it("throws with the status code when the download fails", async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 404 }));

    await expect(downloadImage("https://ideogram.ai/gone.png", fetchImpl)).rejects.toThrow(/404/);
  });
});

describe("generateImage", () => {
  it("chains requestGeneration and downloadImage into one call", async () => {
    const bytes = new Uint8Array([9, 9]);
    const fetchImpl = vi.fn(async (url) => {
      if (url === "https://api.ideogram.ai/v1/ideogram-v3/generate") {
        return jsonResponse({ data: [{ url: "https://ideogram.ai/generated/xyz.png" }] });
      }
      if (url === "https://ideogram.ai/generated/xyz.png") {
        return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer };
      }
      throw new Error(`unexpected fetch to ${url}`);
    });

    const buffer = await generateImage(
      { prompt: "a reef lagoon", aspectRatio: "16x10", apiKey: "k" },
      fetchImpl,
    );

    expect(buffer).toBeInstanceOf(Buffer);
    expect([...buffer]).toEqual([9, 9]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
