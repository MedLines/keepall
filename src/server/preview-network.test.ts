import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { brotliCompressSync, deflateSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { fetchLinkPreview, PreviewFetchError, PreviewUrlBlockedError } from "./preview-fetch";
import { fetchPreviewImage, MAX_PREVIEW_IMAGE_BYTES } from "./preview-image-fetch";

/*
 * The preview fetchers with their real network code against a local server. DNS answers come from `dns`. The socket
 * hook notes the address the code asked to connect to, then connects to the local server in its place.
 */
const { dns, connected } = vi.hoisted(() => ({ dns: new Map<string, string[]>(), connected: [] as string[] }));
const PUBLIC = "93.184.216.34";
let server: Server;
let port = 0;
let listener: RequestListener;

vi.mock("node:dns/promises", () => {
  const lookup = async (hostname: string, options: { all?: boolean }) => {
    const answers = (dns.get(hostname) ?? []).map(address => ({ address, family: 4 }));
    if (!answers.length) throw Object.assign(new Error(`getaddrinfo ENOTFOUND ${hostname}`), { code: "ENOTFOUND" });
    return options.all ? answers : answers[0];
  };
  return { lookup, default: { lookup } };
});
vi.mock("node:http", async importOriginal => {
  const http = await importOriginal<typeof import("node:http")>();
  const request = (url: URL, options: import("node:http").RequestOptions, onResponse: (response: import("node:http").IncomingMessage) => void) =>
    http.request(url, {
      ...options,
      lookup: (hostname, lookupOptions, callback) => options.lookup!(hostname, lookupOptions, (error, address) => {
        connected.push(String(address));
        callback(error, "127.0.0.1", 4);
      }),
    }, onResponse);
  return { ...http, request, default: { ...http, request } };
});

beforeEach(async () => {
  dns.clear();
  connected.length = 0;
  dns.set("site.example", [PUBLIC]);
  server = createServer((request, response) => listener(request, response));
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
});

const page = (host = "site.example", path = "/") => `http://${host}:${port}${path}`;
const html = '<head><meta property="og:title" content="Local title"></head>';
const pageAt = (body: string | Buffer, headers: Record<string, string> = {}): RequestListener => (_request, response) => {
  response.writeHead(200, { "Content-Type": "text/html", ...headers }).end(body);
};

test("connects to the address it checked and says who is asking", async () => {
  const seen: Record<string, unknown>[] = [];
  listener = (request, response) => { seen.push(request.headers); pageAt(html)(request, response); };
  await expect(fetchLinkPreview(page())).resolves.toMatchObject({ title: "Local title" });
  expect(connected).toEqual([PUBLIC]);
  expect(seen[0]).toMatchObject({ "user-agent": "KeepallPreview/1.0", "accept-language": "*", accept: expect.stringContaining("text/html"), "accept-encoding": "identity" });
});

test.each([
  ["page", () => fetchLinkPreview(page("mixed.example"))],
  ["image", () => fetchPreviewImage(page("mixed.example", "/a.png"))],
])("refuses a %s host with a private address among its answers", async (_kind, run) => {
  dns.set("mixed.example", [PUBLIC, "10.0.0.5"]);
  listener = vi.fn(pageAt(html));
  await expect(run()).rejects.toBeInstanceOf(PreviewUrlBlockedError);
  expect(listener).not.toHaveBeenCalled();
});

test.each([
  ["an address", () => "http://169.254.169.254/latest"],
  ["a host with a private address", () => page("inside.example")],
])("refuses a redirect to %s", async (_kind, target) => {
  dns.set("inside.example", ["192.168.1.10"]);
  let requests = 0;
  listener = (_request, response) => { requests += 1; response.writeHead(302, { Location: target() }).end(); };
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewUrlBlockedError);
  await expect(fetchPreviewImage(page())).rejects.toBeInstanceOf(PreviewUrlBlockedError);
  expect(requests).toBe(2);
});

test("reports a host that does not resolve as not allowed, so the client stops asking for it", async () => {
  await expect(fetchLinkPreview(page("gone.example"))).rejects.toBeInstanceOf(PreviewUrlBlockedError);
});

test.each([
  ["gzip", gzipSync], ["br", brotliCompressSync], ["deflate", deflateSync],
] as const)("reads a page a server compressed with %s anyway", async (encoding, compress) => {
  listener = pageAt(compress(Buffer.from(html)), { "Content-Encoding": encoding });
  await expect(fetchLinkPreview(page())).resolves.toMatchObject({ title: "Local title" });
});

test("fails cleanly on an unknown or damaged encoding", async () => {
  listener = pageAt("anything", { "Content-Encoding": "secret" });
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewFetchError);
  listener = pageAt("not gzip at all", { "Content-Encoding": "gzip" });
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewFetchError);
});

test("counts decompressed bytes, so a small response cannot expand past the limit", async () => {
  const bomb = gzipSync(Buffer.alloc(200 * 1024 * 1024));
  expect(bomb.byteLength).toBeLessThan(MAX_PREVIEW_IMAGE_BYTES);
  listener = (_request, response) => { response.writeHead(200, { "Content-Type": "image/png", "Content-Encoding": "gzip" }).end(bomb); };
  const before = process.memoryUsage().arrayBuffers;
  await expect(fetchPreviewImage(page())).rejects.toThrow("Image too large");
  expect(process.memoryUsage().arrayBuffers - before).toBeLessThan(40 * 1024 * 1024);
});

test("a status outside the standard range is a failed preview, not a crash", async () => {
  listener = (_request, response) => { response.writeHead(999, { "Content-Type": "text/html" }).end(html); };
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewFetchError);
});

test("stops waiting for a body that stalls", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    let arrived!: () => void;
    const started = new Promise<void>(resolve => { arrived = resolve; });
    listener = (_request, response) => { response.writeHead(200, { "Content-Type": "text/html" }); response.write("<head>"); arrived(); };
    const result = expect(fetchLinkPreview(page())).rejects.toThrow("Could not fetch URL");
    await started;
    await vi.advanceTimersByTimeAsync(8_001);
    await result;
  } finally { vi.useRealTimers(); }
});

test("fetches an image through the same checks", async () => {
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#407baa" } }).png().toBuffer();
  listener = (_request, response) => { response.writeHead(200, { "Content-Type": "image/png" }).end(png); };
  const image = await fetchPreviewImage(page("site.example", "/a.png"));
  expect(Buffer.from(image.bytes).equals(png)).toBe(true);
  expect(connected).toEqual([PUBLIC]);
});
