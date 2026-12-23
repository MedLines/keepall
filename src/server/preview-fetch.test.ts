import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchLinkPreview, parseOpenGraphHtml } from "./preview-fetch";

describe("parseOpenGraphHtml", () => {
  test("reads og tags and resolves relative images", () => {
    const html = `
      <html><head>
        <meta property="og:title" content="Hello &amp; Hi" />
        <meta property="og:description" content="Desc" />
        <meta property="og:image" content="/img.png" />
      </head></html>
    `;
    expect(parseOpenGraphHtml(html, "https://example.com/page")).toEqual({
      title: "Hello & Hi",
      description: "Desc",
      imageUrl: "https://example.com/img.png",
    });
  });
});

describe("parseOpenGraphHtml attribute forms", () => {
  const read = (html: string) => parseOpenGraphHtml(html, "https://example.com/page");

  test("accepts either attribute order, either quote, any case and no quotes", () => {
    expect(read(`<META content='Title' data-x="1" PROPERTY='og:title'><meta name="description" content="Text"><meta property=og:image content=/a.png>`))
      .toEqual({ title: "Title", description: "Text", imageUrl: "https://example.com/a.png" });
  });

  test("prefers og:, then twitter:, then the page's own title and description", () => {
    const own = '<title lang="en"> Own &lt;title&gt; </title><meta name="description" content="Own text">';
    const twitter = '<meta name="twitter:title" content="T"><meta name="twitter:description" content="TD"><meta name="twitter:image" content="/t.png">';
    const og = '<meta property="og:title" content="O"><meta property="og:description" content="OD"><meta property="og:image" content="/o.png">';
    expect(read(own)).toEqual({ title: "Own <title>", description: "Own text", imageUrl: "" });
    expect(read(own + twitter)).toEqual({ title: "T", description: "TD", imageUrl: "https://example.com/t.png" });
    expect(read(own + twitter + og)).toEqual({ title: "O", description: "OD", imageUrl: "https://example.com/o.png" });
  });

  test("skips an empty value and keeps the first filled one", () => {
    expect(read('<meta property="og:title" content=""><meta property="og:title" content="First"><meta property="og:title" content="Second">').title).toBe("First");
  });

  test("keeps the other kind of quote and a > inside a quoted value", () => {
    expect(read(`<meta property="og:title" content="It's 5 > 4"><meta name='description' content='Say "hi"'>`))
      .toMatchObject({ title: "It's 5 > 4", description: 'Say "hi"' });
  });

  test("reads the rest of the page after a quote that is never closed", () => {
    expect(read(`<meta name='x content=1><meta property="og:title" content="After"><title>Own</title>`).title).toBe("After");
  });

  test.each([
    ["the next tag's quote closes", `<meta name="author" content="Foo />\n<meta property="og:title" content="After">`],
    ["a word in the page closes", `<meta name="author" content='Foo"><meta property="og:title" content="After"></head><p>We don't`],
  ])("reads the tags after a quote that only %s", (_name, page) => {
    expect(read(page).title).toBe("After");
  });

  test("keeps markup inside a quoted value", () => {
    expect(read(`<meta name="description" content="Use <b> > <i>, then <meta> tags"><meta property="og:title" content="After">`)).toMatchObject({ title: "After" });
    expect(read(`<meta name="description" content="Type <meta charset='utf-8'> first">`).description).toBe("Type <meta charset='utf-8'> first");
  });

  test("ignores tags and attributes that only start with the same letters", () => {
    expect(read('<metadata property="og:title" content="A"></metadata><titlebar>B</titlebar><meta data-property="og:title" content="C"><title>D</title>').title).toBe("D");
  });

  test.each([
    ["unclosed meta tags", "<meta "],
    ["unclosed meta tags with a property", '<meta property="og:title" '],
    ["unclosed meta tags with content", '<meta content="x" '],
    ["closed meta tags without content", '<meta property="og:title">'],
    ["meta tags with an open double quote", '<meta content="'],
    ["meta tags with mixed open quotes", `<meta a="<meta b='`],
    ["quotes that run into the next tag", `<meta a="><meta b='>`],
    ["unclosed title tags", "<title"],
    ["title tags never ended", "<title>"],
    ["title tags with other tags inside", "<title>a<b>"],
    ["spaces before an equals sign", "<meta a          "],
    ["equals signs", "<meta ===="],
    ["bare angle brackets", "<"],
    ["slashes", "<meta/"],
    ["attributes", " a=b"],
  ])("reads 5 MB of %s in under 200 ms", (_name, unit) => {
    const html = "<meta " + unit.repeat(Math.ceil((5 * 1024 * 1024) / unit.length));
    // CPU time and the best of five runs, because the machine running this may be busy.
    let best = Infinity;
    for (let run = 0; run < 5 && best >= 200; run += 1) {
      const started = process.cpuUsage();
      parseOpenGraphHtml(html, "https://example.com/page");
      const { user, system } = process.cpuUsage(started);
      best = Math.min(best, (user + system) / 1000);
    }
    expect(best).toBeLessThan(200);
  });
});

describe("fetchLinkPreview", () => {
  afterEach(() => vi.useRealTimers());

  const metadata = '<title>Swipe file</title><meta property="og:description" content="Design reference" /><meta property="og:image" content="/cover.jpg" />';
  const assertUrl = async (raw: string) => new URL(raw);

  test("extracts metadata from a page larger than the old 1 MB limit", async () => {
    const html = `<head>${metadata}</head><body>${"x".repeat(2_100_000)}</body>`;
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(html, { headers: { "content-type": "text/html" } })),
    })).resolves.toEqual({ title: "Swipe file", description: "Design reference", imageUrl: "https://example.com/cover.jpg" });
  });

  test("cancels the body once a complete preview is found in the head", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(controller) { controller.enqueue(new TextEncoder().encode(`<head>${metadata}</head>`)); },
      cancel,
    });
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(body)),
    })).resolves.toMatchObject({ title: "Swipe file", imageUrl: "https://example.com/cover.jpg" });
    expect(cancel).toHaveBeenCalledOnce();
  }, 1000);

  test("reads metadata streamed into the body after a large page", async () => {
    const html = `<head><title>Fallback</title></head><body>${"x".repeat(2_100_000)}<meta property="og:title" content="Late title" />${metadata}</body>`;
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(html, { headers: { "content-type": "text/html" } })),
    })).resolves.toMatchObject({ title: "Late title", description: "Design reference" });
  });

  test("keeps usable metadata when the 5 MiB cap is reached", async () => {
    const html = `<head><title>Useful title</title></head><body>${"x".repeat(6 * 1024 * 1024)}</body>`;
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(html, { headers: { "content-type": "text/html" } })),
    })).resolves.toEqual({ title: "Useful title", description: "", imageUrl: "" });
  });

  test("cancels an oversized body without metadata before reading further chunks", async () => {
    const cancel = vi.fn();
    let chunks = 0;
    const body = new ReadableStream({
      pull(controller) {
        chunks += 1;
        controller.enqueue(new Uint8Array(1024 * 1024).fill(120));
        if (chunks === 7) controller.close();
      },
      cancel,
    });
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(body)),
    })).rejects.toThrow("Response too large");
    expect(cancel).toHaveBeenCalledOnce();
    expect(chunks).toBeLessThanOrEqual(6);
  }, 1000);

  test("keeps the timeout active while reading a stalled body", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn(async (_url, init) => new Response(new ReadableStream({
      start(controller) {
        init?.signal?.addEventListener("abort", () => controller.error(new Error("aborted")), { once: true });
      },
    })));
    const result = expect(fetchLinkPreview("https://example.com", { assertUrl, fetchImpl })).rejects.toThrow("Could not fetch URL");
    await vi.advanceTimersByTimeAsync(8_001);
    await result;
  }, 1000);

  test("does not parse metadata beyond the cap within a large chunk", async () => {
    const html = "x".repeat(5 * 1024 * 1024) + metadata;
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(html, { headers: { "content-type": "text/html" } })),
    })).rejects.toThrow("Response too large");
  });

  test("decodes UTF-8 characters and metadata split across chunks", async () => {
    const bytes = new TextEncoder().encode(`<head><title>Café</title>${metadata.replace('<title>Swipe file</title>', '')}</head>`);
    const split = bytes.indexOf(0xc3) + 1;
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes.subarray(0, split));
        controller.enqueue(bytes.subarray(split));
        controller.close();
      },
    });
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(body)),
    })).resolves.toMatchObject({ title: "Café", imageUrl: "https://example.com/cover.jpg" });
  });

  test("finds </head> split across chunks and stops there", async () => {
    const cancel = vi.fn();
    const parts = [`<head>${metadata}</he`, "ad", "><body>"];
    const body = new ReadableStream({
      pull(controller) {
        const part = parts.shift();
        if (part !== undefined) controller.enqueue(new TextEncoder().encode(part));
      },
      cancel,
    });
    await expect(fetchLinkPreview("https://example.com", {
      assertUrl, fetchImpl: vi.fn().mockResolvedValue(new Response(body)),
    })).resolves.toMatchObject({ title: "Swipe file" });
    expect(cancel).toHaveBeenCalledOnce();
  }, 1000);

  test("follows one redirect and parses HTML", async () => {
    const assertUrl = vi.fn(async (raw: string) => new URL(raw));
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://example.com/final" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          `<meta property="og:title" content="Final" /><meta property="og:image" content="https://cdn.example.com/a.jpg" />`,
          {
            status: 200,
            headers: { "content-type": "text/html" },
          },
        ),
      );

    const preview = await fetchLinkPreview("https://example.com/start", {
      fetchImpl,
      assertUrl,
    });

    expect(assertUrl).toHaveBeenCalledTimes(2);
    expect(preview).toEqual({
      title: "Final",
      description: "",
      imageUrl: "https://cdn.example.com/a.jpg",
    });
  });
});
