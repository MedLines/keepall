import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { expect, test, vi } from "vitest";
import { AddressLookupError, fetchPublicArticlePage, resolveArticleAddress } from "./article-http";
import { PreviewUrlBlockedError } from "./preview-ssrf";

const { resolveDns, httpRequest, httpsRequest } = vi.hoisted(() => ({ resolveDns: vi.fn(), httpRequest: vi.fn(), httpsRequest: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup: resolveDns, default: { lookup: resolveDns } }));
vi.mock("node:http", () => ({ request: httpRequest, default: { request: httpRequest } }));
vi.mock("node:https", () => ({ request: httpsRequest, default: { request: httpsRequest } }));

test.each([
  "http://127.0.0.1/", "http://10.0.0.1/", "http://169.254.169.254/", "http://[::1]/", "http://[0:0:0:0:0:0:0:1]/",
  "http://[::ffff:7f00:1]/", "http://[::ffff:192.168.0.1]/", "http://[fd00::1]/", "http://[2001::1]/", "http://[2001:db8::1]/", "http://192.0.2.1/", "http://[fe80::1]/", "https://user:secret@example.com/", "http://localhost./",
])("rejects private or credentialed target %s before requesting", async raw => {
  httpRequest.mockClear(); httpsRequest.mockClear();
  await expect(fetchPublicArticlePage(raw, new AbortController().signal)).rejects.toThrow();
  expect(httpRequest).not.toHaveBeenCalled();
  expect(httpsRequest).not.toHaveBeenCalled();
});

test("rejects mixed public/private DNS answers", async () => {
  const dns = vi.fn().mockResolvedValue([{ address: "93.184.216.34", family: 4 }, { address: "127.0.0.1", family: 4 }]);
  await expect(resolveArticleAddress("https://rebind.example", dns)).rejects.toThrow(/blocked/);
  expect(dns).toHaveBeenCalledWith("rebind.example", { all: true });
});

test("rejects hosts that resolve to blocked addresses and allows public ones", async () => {
  const dns = vi.fn().mockResolvedValueOnce([{ address: "169.254.169.254", family: 4 }]).mockResolvedValueOnce([{ address: "93.184.216.34", family: 4 }]);
  await expect(resolveArticleAddress("https://evil.example", dns)).rejects.toBeInstanceOf(PreviewUrlBlockedError);
  const { url, addresses } = await resolveArticleAddress("https://example.com/page", dns);
  expect(url.hostname).toBe("example.com");
  expect(addresses).toEqual([{ address: "93.184.216.34", family: 4 }]);
});

test("tells a failed lookup apart from a blocked address", async () => {
  await expect(resolveArticleAddress("https://gone.example", vi.fn().mockRejectedValue(new Error("ENOTFOUND")))).rejects.toBeInstanceOf(AddressLookupError);
});

test("pins request lookup to the approved addresses and removes DNS abort listener", async () => {
  const approved = [{ address: "93.184.216.34", family: 4 }, { address: "93.184.216.35", family: 4 }];
  resolveDns.mockResolvedValue(approved);
  const request = Object.assign(new EventEmitter(), { end: vi.fn() });
  httpsRequest.mockImplementation((_url, options, onResponse) => {
    const lookupResult = vi.fn();
    options.lookup("example.com", { all: false }, lookupResult);
    expect(lookupResult).toHaveBeenCalledWith(null, "93.184.216.34", 4);
    options.lookup("example.com", { all: true }, lookupResult);
    expect(lookupResult).toHaveBeenLastCalledWith(null, approved);
    expect(options).toMatchObject({ agent: false, method: "GET" });
    const response = Object.assign(Readable.from([Buffer.from("captured page")]), { statusCode: 200, headers: { "content-type": "text/html" } });
    onResponse(response);
    return request;
  });
  const signal = new AbortController().signal;
  const removed = vi.spyOn(signal, "removeEventListener");
  const response = await fetchPublicArticlePage("https://example.com/story", signal);
  expect(await response.text()).toBe("captured page");
  expect(resolveDns).toHaveBeenCalledTimes(1);
  expect(request.end).toHaveBeenCalledTimes(1);
  expect(removed).toHaveBeenCalledWith("abort", expect.any(Function));
});

test("a stalled DNS lookup aborts with the global capture signal", async () => {
  resolveDns.mockImplementation(() => new Promise(() => {}));
  const controller = new AbortController();
  const pending = fetchPublicArticlePage("https://slow.example", controller.signal);
  controller.abort(new Error("Capture timed out"));
  await expect(pending).rejects.toThrow("Capture timed out");
});

test("uses an explicit image Accept header while retaining pinned DNS", async () => {
  resolveDns.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
  httpsRequest.mockImplementation((_url, options, onResponse) => {
    expect(options.headers.Accept).toBe("image/webp,image/png,image/jpeg");
    const pinned = vi.fn();
    options.lookup("example.com", {}, pinned);
    expect(pinned).toHaveBeenCalledWith(null, "93.184.216.34", 4);
    onResponse(Object.assign(Readable.from([Buffer.from("image bytes")]), { statusCode: 200, headers: { "content-type": "image/webp" } }));
    return Object.assign(new EventEmitter(), { end: vi.fn() });
  });
  const result = await fetchPublicArticlePage("https://example.com/chart.webp", new AbortController().signal, "image/webp,image/png,image/jpeg");
  expect(await result.text()).toBe("image bytes");
});
