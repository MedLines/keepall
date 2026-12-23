import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fetchPublicArticlePage } from "@/server/article-http";
import { PREVIEW_RATE_LIMIT } from "@/server/rate-limit";

// Only the network is replaced; parsing, checks and image encoding are the real ones.
vi.mock("@/server/article-http", async importOriginal => ({
  ...await importOriginal<typeof import("@/server/article-http")>(),
  fetchPublicArticlePage: vi.fn(),
}));

const HOST = "https://keepall.example";
type Post = (request: Request) => Promise<Response>;
const routes: Record<"preview" | "preview-image", Post> = { preview: async () => new Response(), "preview-image": async () => new Response() };

beforeEach(async () => {
  // Each test gets routes with fresh limiters.
  vi.resetModules();
  routes.preview = (await import("./preview/route")).POST;
  routes["preview-image"] = (await import("./preview-image/route")).POST;
  const { fetchPublicArticlePage: fresh } = await import("@/server/article-http");
  network = vi.mocked(fresh).mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });
let network = vi.mocked(fetchPublicArticlePage);

function send(route: keyof typeof routes, body: string, headers: Record<string, string> = { origin: HOST }) {
  return routes[route](new Request(`${HOST}/api/${route}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body }));
}
const target = JSON.stringify({ url: "https://site.example/a" });

describe.each(["preview", "preview-image"] as const)("/api/%s", route => {
  test.each([
    ["no Origin", {}],
    ["another site's Origin", { origin: "https://other.example" }],
    ["an opaque Origin", { origin: "null" }],
    ["a cross-site fetch", { origin: HOST, "sec-fetch-site": "cross-site" }],
  ])("refuses %s without fetching", async (_name, headers) => {
    expect((await send(route, target, headers as Record<string, string>)).status).toBe(403);
    expect(network).not.toHaveBeenCalled();
  });

  test("refuses an oversized or malformed body without fetching", async () => {
    for (const body of [JSON.stringify({ url: "https://site.example/", padding: "x".repeat(20_000) }), "null", "[]", "nope", '{"url":1}', '{"url":" "}']) {
      expect((await send(route, body)).status).toBe(400);
    }
    expect(network).not.toHaveBeenCalled();
  });

  test("refuses a private address", async () => {
    expect((await send(route, JSON.stringify({ url: "http://169.254.169.254/latest" }))).status).toBe(400);
    expect(network).not.toHaveBeenCalled();
  });

  test("limits one network, leaves others alone, and lets it back in", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000_000 });
    network.mockImplementation(async () => new Response(null, { status: 404 }));
    const from = (ip: string) => send(route, target, { origin: HOST, "x-vercel-forwarded-for": ip });
    for (let count = 0; count < PREVIEW_RATE_LIMIT.limit; count += 1) expect((await from("2001:db8:1:2::1")).status).toBe(502);
    vi.setSystemTime(1_000_000 + 20_000);
    const refused = await from("2001:db8:1:2:ffff::9");
    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBe("40");
    expect(network).toHaveBeenCalledTimes(PREVIEW_RATE_LIMIT.limit);
    expect((await from("2001:db8:1:3::1")).status).toBe(502);
    vi.setSystemTime(1_000_000 + 60_000);
    expect((await from("2001:db8:1:2::1")).status).toBe(502);
  });
});

test("returns a page's metadata", async () => {
  network.mockResolvedValue(new Response('<title>Site</title><meta name="description" content="Text">', { headers: { "content-type": "text/html" } }));
  const response = await send("preview", target);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ title: "Site", description: "Text", imageUrl: "" });
});

test("re-encodes a real image and refuses SVG labelled as PNG", async () => {
  const png = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#407baa" } }).png().toBuffer();
  network.mockResolvedValueOnce(new Response(png, { headers: { "content-type": "image/png" } }));
  const image = await send("preview-image", target);
  expect(image.status).toBe(200);
  expect(image.headers.get("content-type")).toBe("image/webp");
  expect(await sharp(Buffer.from(await image.arrayBuffer())).metadata()).toMatchObject({ format: "webp", width: 20 });

  network.mockResolvedValueOnce(new Response('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', { headers: { "content-type": "image/png" } }));
  expect((await send("preview-image", target)).status).toBe(502);
});
