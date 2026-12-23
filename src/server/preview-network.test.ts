import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo, LookupFunction } from "node:net";
import { brotliCompressSync, deflateRawSync, deflateSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { fetchArticle } from "./article-fetch";
import { fetchPublicArticlePage } from "./article-http";
import { fetchLinkPreview, PreviewFetchError, PreviewUrlBlockedError } from "./preview-fetch";
import { fetchPreviewImage, MAX_PREVIEW_IMAGE_BYTES } from "./preview-image-fetch";

/*
 * The preview fetchers with their real network code against a local server. DNS answers come from `dns`. The socket
 * hook notes each address the code tries to connect to, and sends it to the local server in its place, or to a local
 * address where nothing listens if it is the dead one.
 */
const { dns, connected } = vi.hoisted(() => ({ dns: new Map<string, string[]>(), connected: [] as string[] }));
const PUBLIC = "93.184.216.34";
const DEAD = "93.184.216.35";
const REFUSES_CONNECTIONS = "127.0.0.9";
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
  const request = (url: URL, options: import("node:http").RequestOptions, onResponse: (response: import("node:http").IncomingMessage) => void) => {
    const real = new Map<string, string>();
    const local = (address: string) => {
      const stand = address === DEAD ? REFUSES_CONNECTIONS : "127.0.0.1";
      real.set(stand, address);
      return stand;
    };
    // Answers a moment later, so the socket's first connection attempt comes after the listener below is in place.
    const lookup: LookupFunction = (hostname, lookupOptions, callback) => options.lookup!(hostname, lookupOptions, (error, answer, family) => setImmediate(() => {
      if (Array.isArray(answer)) callback(error, answer.map(entry => ({ ...entry, address: local(entry.address) })));
      else callback(error, local(answer), family);
    }));
    return http.request(url, { ...options, lookup }, onResponse)
      .once("socket", socket => socket.on("connectionAttempt", (address: string) => { connected.push(real.get(address) ?? address); }));
  };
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
  ["gzip", "gzip", gzipSync], ["br", "br", brotliCompressSync], ["deflate", "deflate", deflateSync],
  ["deflate without its zlib header", "deflate", deflateRawSync],
] as const)("reads a page a server compressed with %s anyway", async (_name, encoding, compress) => {
  listener = pageAt(compress(Buffer.from(html)), { "Content-Encoding": encoding });
  await expect(fetchLinkPreview(page())).resolves.toMatchObject({ title: "Local title" });
});

test.each(["none", "utf-8", "aws-chunked"])("reads a page labelled with the unknown encoding %s as it came", async encoding => {
  listener = pageAt(html, { "Content-Encoding": encoding });
  await expect(fetchLinkPreview(page())).resolves.toMatchObject({ title: "Local title" });
});

test.each(["gzip", "br", "deflate"])("fails cleanly on damaged %s", async encoding => {
  listener = pageAt("not compressed at all", { "Content-Encoding": encoding });
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewFetchError);
});

test.each([
  ["gzip", gzipSync], ["deflate", deflateRawSync],
] as const)("counts decompressed bytes, so a small %s response cannot expand past the limit", async (encoding, compress) => {
  const bomb = compress(Buffer.alloc(200 * 1024 * 1024));
  expect(bomb.byteLength).toBeLessThan(MAX_PREVIEW_IMAGE_BYTES);
  listener = (_request, response) => { response.writeHead(200, { "Content-Type": "image/png", "Content-Encoding": encoding }).end(bomb); };
  const before = process.memoryUsage().arrayBuffers;
  await expect(fetchPreviewImage(page())).rejects.toThrow("Image too large");
  expect(process.memoryUsage().arrayBuffers - before).toBeLessThan(40 * 1024 * 1024);
});

test("a status outside the standard range is a failed preview, not a crash", async () => {
  listener = (_request, response) => { response.writeHead(999, { "Content-Type": "text/html" }).end(html); };
  await expect(fetchLinkPreview(page())).rejects.toBeInstanceOf(PreviewFetchError);
});

/** Answer with exactly these bytes, which a Node server would not send by itself. */
const raw = (text: string): RequestListener => request => { request.socket.write(text); };
const SWITCHING = "HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n";

test("a server that switches protocols is a failed fetch on every route", async () => {
  listener = raw(SWITCHING);
  await expect(fetchLinkPreview(page())).rejects.toThrow("Could not fetch URL");
  await expect(fetchPreviewImage(page())).rejects.toThrow("Could not fetch image");
  await expect(fetchArticle(page())).rejects.toMatchObject({ code: "unreachable" });
});

test.each<[string, RequestListener]>([
  ["switches protocols", raw(SWITCHING)],
  ["switches protocols without saying to what", raw("HTTP/1.1 101 Switching Protocols\r\n\r\n")],
  ["hangs up", request => { request.socket.destroy(); }],
  ["hangs up inside the headers", request => { request.socket.end("HTTP/1.1 200 OK\r\nContent-Type: "); }],
  ["does not speak HTTP", raw("hello\r\n\r\n")],
])("settles without the caller's abort when a server %s", async (_name, answer) => {
  listener = answer;
  await expect(fetchPublicArticlePage(page(), new AbortController().signal)).rejects.toThrow();
});

test.each<[string, RequestListener]>([
  ["never answers", () => {}],
  ["only ever sends interim answers", raw("HTTP/1.1 100 Continue\r\n\r\nHTTP/1.1 103 Early Hints\r\n\r\n")],
  ["stops inside the headers", raw("HTTP/1.1 200 OK\r\nContent-Type: ")],
])("settles on the caller's abort when a server %s", async (_name, answer) => {
  const controller = new AbortController();
  listener = (request, response) => { answer(request, response); setTimeout(() => controller.abort(), 50); };
  await expect(fetchPublicArticlePage(page(), controller.signal)).rejects.toMatchObject({ name: "AbortError" });
});

const CHUNK = `10000\r\n${"a".repeat(0x10000)}\r\n`;
/** Send this head, then a body that goes on for as long as the client keeps the connection open. */
const endless = (head: string, start = Buffer.alloc(0)): RequestListener => request => {
  const { socket } = request;
  socket.on("error", () => {});
  const send = () => { while (!socket.destroyed && socket.write(CHUNK)); };
  socket.on("drain", send);
  socket.write(`HTTP/1.1 ${head}\r\nTransfer-Encoding: chunked\r\n\r\n`);
  if (start.byteLength) socket.write(Buffer.concat([Buffer.from(`${start.byteLength.toString(16)}\r\n`), start, Buffer.from("\r\n")]));
  send();
};
const openConnections = () => new Promise<number>((resolve, reject) => server.getConnections((error, count) => error ? reject(error) : resolve(count)));

test.each([
  ["an empty 204", "204 No Content\r\nContent-Type: text/html"],
  ["an empty 205", "205 Reset Content\r\nContent-Type: text/html"],
  ["an empty 304", "304 Not Modified\r\nContent-Type: text/html"],
  ["a redirect to nowhere", "302 Found\r\nContent-Type: text/html"],
  ["an error page", "404 Not Found\r\nContent-Type: text/html"],
  ["a status outside the standard range", "999 Denied\r\nContent-Type: text/html"],
  ["another type of file", "200 OK\r\nContent-Type: video/mp4"],
  ["a page without end", "200 OK\r\nContent-Type: text/html"],
  ["an unknown encoding", "200 OK\r\nContent-Type: text/html\r\nContent-Encoding: none"],
  ["damaged gzip", "200 OK\r\nContent-Type: text/html\r\nContent-Encoding: gzip"],
  ["damaged deflate", "200 OK\r\nContent-Type: text/html\r\nContent-Encoding: deflate"],
  ["an image without end", "200 OK\r\nContent-Type: image/png"],
])("closes the connection after %s with an endless body", { timeout: 20_000 }, async (_name, head) => {
  listener = endless(head);
  for (const fetchIt of [fetchLinkPreview, fetchPreviewImage, fetchArticle]) {
    await fetchIt(page()).catch(() => {});
    await vi.waitFor(async () => expect(await openConnections()).toBe(0));
  }
});

test.each([
  ["gzip", gzipSync], ["br", brotliCompressSync], ["deflate", deflateSync],
] as const)("closes the connection after a complete %s page that endless bytes follow", { timeout: 20_000 }, async (encoding, compress) => {
  listener = endless(`200 OK\r\nContent-Type: text/html\r\nContent-Encoding: ${encoding}`, compress(Buffer.from(html)));
  await fetchLinkPreview(page()).catch(() => {});
  await vi.waitFor(async () => expect(await openConnections()).toBe(0));
});

test("tries the next address it checked when the first one does not answer", async () => {
  dns.set("site.example", [DEAD, PUBLIC]);
  listener = pageAt(html);
  await expect(fetchLinkPreview(page())).resolves.toMatchObject({ title: "Local title" });
  expect(connected).toEqual([DEAD, PUBLIC]);
});

test("connects to no address besides those it checked, even when DNS changes its answer", async () => {
  dns.set("site.example", [DEAD]);
  const changing = vi.spyOn(dns, "get").mockImplementationOnce(() => [DEAD]).mockImplementation(() => [PUBLIC]);
  listener = vi.fn(pageAt(html));
  await expect(fetchLinkPreview(page())).rejects.toThrow("Could not fetch URL");
  changing.mockRestore();
  expect(connected).toEqual([DEAD]);
  expect(listener).not.toHaveBeenCalled();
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
