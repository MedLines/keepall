import { describe, expect, test } from "vitest";
import {
  applyLinkEdit,
  applyLinkPreviewResult,
  applyLinkPreviewRetry,
  buildLink,
  captureCollectionConflict,
  captureTagConflict,
  coerceLinkPreviewFields,
  EMPTY_LINK_PREVIEW,
  LINK_PREVIEW_PENDING_LEASE_MS,
  linkListTitle,
  linkNeedsPreviewRetry,
  linkToNote,
  LinkValidationError,
  markLinkPreviewPending,
  normalizeLinkUrl,
} from "./link";

describe("buildLink", () => {
  test("creates a link with a trimmed http URL", () => {
    const link = buildLink(
      { url: "  https://example.com/x  " },
      { id: "link-1", now: 1000 },
    );

    expect(link).toEqual({
      id: "link-1",
      type: "link",
      title: "",
      url: "https://example.com/x",
      ...EMPTY_LINK_PREVIEW,
      tagIds: [],
      collectionIds: [],
      createdAt: 1000,
      updatedAt: 1000,
    });
  });

  test("rejects javascript URLs", () => {
    expect(() => buildLink({ url: "javascript:alert(1)" })).toThrow(
      LinkValidationError,
    );
  });
});

describe("applyLinkEdit", () => {
  test("keeps a personal note separate from fetched description", () => {
    const link = { ...buildLink({ url: "https://example.com" }), previewDescription: "Website copy" };
    const edited = applyLinkEdit(link, { url: link.url, noteContent: "## My note", noteFormat: "markdown" });
    expect(edited.previewDescription).toBe("Website copy");
    expect(edited.noteContent).toBe("## My note");
    expect(edited.noteFormat).toBe("markdown");
    expect(applyLinkEdit(edited, { url: link.url, noteFormat: "plain" }).noteFormat).toBeUndefined();
  });
  test("keeps id and createdAt and updates url", () => {
    const link = buildLink(
      { url: "https://example.com/old" },
      { id: "l1", now: 1000 },
    );

    expect(
      applyLinkEdit(link, { url: "  https://example.com/new  " }, { now: 2000 }),
    ).toEqual({
      ...link,
      url: "https://example.com/new",
      ...EMPTY_LINK_PREVIEW,
      updatedAt: 2000,
    });
  });

  test("clears preview when the URL changes", () => {
    const link = {
      ...buildLink({ url: "https://example.com/old" }, { id: "l1", now: 1 }),
      previewStatus: "ready" as const,
      previewTitle: "Old",
      previewImageUrl: "https://cdn.example.com/a.png",
      previewRetry: "none" as const,
    };

    const next = applyLinkEdit(link, { url: "https://example.com/new" });
    expect(next.previewStatus).toBe("idle");
    expect(next.previewTitle).toBe("");
    expect(next.previewImageUrl).toBe("");
    expect(next.previewAssetId).toBeNull();
    expect(next.previewRetry).toBeNull();
  });

  test("rejects javascript URLs", () => {
    const link = buildLink({ url: "https://example.com" }, { id: "l1", now: 1 });
    expect(() => applyLinkEdit(link, { url: "javascript:alert(1)" })).toThrow(
      LinkValidationError,
    );
  });
});

describe("linkToNote", () => {
  test("keeps the note's line breaks and the link's identity", () => {
    const link = { ...buildLink({ url: "https://example.com", title: "Saved page", noteContent: "a" }, { id: "l1", now: 1 }), tagIds: ["t"], collectionIds: ["c"] };
    expect(linkToNote(link, { noteContent: "  1. One\n2. Two  " }, { now: 5 })).toEqual({
      id: "l1", type: "note", title: "Saved page", content: "1. One\n2. Two", tagIds: ["t"], collectionIds: ["c"], createdAt: 1, updatedAt: 5,
    });
  });
  test("keeps Markdown content as written", () => {
    const link = buildLink({ url: "https://example.com", noteContent: "# Hi", noteFormat: "markdown" });
    expect(linkToNote(link, { noteContent: "# Hi\n" })).toMatchObject({ content: "# Hi\n", format: "markdown" });
  });
  test("refuses to drop both URL and note", () => {
    const link = buildLink({ url: "https://example.com" });
    expect(() => linkToNote(link, { noteContent: " " })).toThrow(LinkValidationError);
  });
});

describe("linkListTitle", () => {
  test("uses the hostname when the title is empty", () => {
    const link = buildLink(
      { url: "https://example.com/path" },
      { id: "l1", now: 1 },
    );
    expect(linkListTitle(link)).toBe("example.com");
  });

  test("prefers previewTitle when user title is empty", () => {
    const link = {
      ...buildLink({ url: "https://example.com" }, { id: "l1", now: 1 }),
      previewTitle: "From OG",
    };
    expect(linkListTitle(link)).toBe("From OG");
  });

  test("prefers user title over previewTitle", () => {
    const link = {
      ...buildLink(
        { title: "Mine", url: "https://example.com" },
        { id: "l1", now: 1 },
      ),
      previewTitle: "From OG",
    };
    expect(linkListTitle(link)).toBe("Mine");
  });
});

describe("link preview state helpers", () => {
  test("marks pending and applies ready or failed results", () => {
    const link = {
      ...buildLink({ url: "https://example.com" }, { id: "l1", now: 1 }),
      previewAssetId: "asset-old",
    };
    const pending = markLinkPreviewPending(link, { now: 2 });
    expect(pending.previewStatus).toBe("pending");
    expect(pending.previewAttemptedAt).toBe(2);
    expect(pending.previewRetry).toBeNull();

    const ready = applyLinkPreviewResult(
      pending,
      {
        status: "ready",
        title: "Hello",
        description: "World",
        imageUrl: "https://cdn.example.com/i.png",
      },
      { now: 3 },
    );
    expect(ready.previewStatus).toBe("ready");
    expect(ready.previewTitle).toBe("Hello");
    expect(ready.previewImageUrl).toBe("https://cdn.example.com/i.png");
    expect(ready.previewAssetId).toBeNull();
    expect(ready.previewRetry).toBe("network");

    const failed = applyLinkPreviewResult(
      pending,
      { status: "failed" },
      { now: 4 },
    );
    expect(failed.previewStatus).toBe("failed");
    expect(failed.previewRetry).toBe("network");
  });

  test("coerce fills missing retry fields on older rows", () => {
    expect(
      coerceLinkPreviewFields({
        previewStatus: "failed",
        previewTitle: "t",
      }),
    ).toEqual({
      previewStatus: "failed",
      previewTitle: "t",
      previewDescription: "",
      previewImageUrl: "",
      previewAssetId: null,
      previewRetry: null,
      previewAttemptedAt: null,
    });
  });

  test("linkNeedsPreviewRetry honors network, none, failed, and dead pending", () => {
    const base = buildLink({ url: "https://example.com" }, { id: "l1", now: 1 });

    expect(
      linkNeedsPreviewRetry({ ...base, previewRetry: "network" }, 100),
    ).toBe(true);
    expect(linkNeedsPreviewRetry({ ...base, previewRetry: "none" }, 100)).toBe(
      false,
    );
    expect(
      linkNeedsPreviewRetry({ ...base, previewStatus: "failed" }, 100),
    ).toBe(true);

    const freshPending = markLinkPreviewPending(base, { now: 1000 });
    expect(linkNeedsPreviewRetry(freshPending, 1000 + 1_000)).toBe(false);
    expect(
      linkNeedsPreviewRetry(
        freshPending,
        1000 + LINK_PREVIEW_PENDING_LEASE_MS,
      ),
    ).toBe(true);

    expect(
      linkNeedsPreviewRetry(
        applyLinkPreviewRetry(base, "none", { now: 5 }),
        9999,
      ),
    ).toBe(false);
  });
});

describe("normalizeLinkUrl", () => {
  test("strips www, trailing slash, and hash; lowercases host", () => {
    expect(normalizeLinkUrl("HTTPS://WWW.Example.com/Path/?q=1#frag")).toBe(
      "https://example.com/Path?q=1",
    );
    expect(normalizeLinkUrl("example.com/a/")).toBe("https://example.com/a");
  });

  test("rejects non-http schemes", () => {
    expect(normalizeLinkUrl("javascript:alert(1)")).toBeNull();
  });

  test.each([
    // A port that is not the scheme's default is part of the address.
    ["http://localhost:3000/", "http://localhost:3000/"],
    ["http://localhost:8080/", "http://localhost:8080/"],
    ["https://WWW.Example.com:8443/Path/?q=1#frag", "https://example.com:8443/Path?q=1"],
    ["http://example.com:443/", "http://example.com:443/"],
    ["https://example.com:80/", "https://example.com:80/"],
    ["http://127.0.0.1:5173/app/", "http://127.0.0.1:5173/app"],
    ["http://[::1]:3000/a/", "http://[::1]:3000/a"],
    // Default ports are not.
    ["http://example.com:80/a", "http://example.com/a"],
    ["https://example.com:443/a", "https://example.com/a"],
    ["http://[::1]:80/", "http://[::1]/"],
  ])("compares ports: %s", (url, key) => {
    expect(normalizeLinkUrl(url)).toBe(key);
  });

  // Stored keys depend on these: a changed byte would make a saved link look new.
  test.each([
    ["https://example.com", "https://example.com/"],
    ["https://example.com/", "https://example.com/"],
    ["http://www.example.com/a/b/", "http://example.com/a/b"],
    ["https://example.com/a//", "https://example.com/a/"],
    ["https://example.com/?a=1&b=2", "https://example.com/?a=1&b=2"],
    ["https://example.com/a/?q=x:80", "https://example.com/a?q=x:80"],
    ["https://example.com/a:8080/b", "https://example.com/a:8080/b"],
    ["https://user:pass@example.com/a", "https://example.com/a"],
    ["https://b\u00fccher.de/\u00e9", "https://xn--bcher-kva.de/%C3%A9"],
    ["https://[2001:DB8::1]/a", "https://[2001:db8::1]/a"],
    ["www.example.com/a b", "https://example.com/a%20b"],
    ["localhost/a", "https://localhost/a"],
    ["  https://example.com/a  ", "https://example.com/a"],
  ])("keeps the key of an address without a port: %s", (url, key) => {
    expect(normalizeLinkUrl(url)).toBe(key);
  });

  test.each([
    ["example.com:8443/x", "https://example.com:8443/x"],
    ["www.example.com:8443/x/#top", "https://example.com:8443/x"],
    ["Example.com:8443", "https://example.com:8443/"],
    ["example.com:8443?q=1", "https://example.com:8443/?q=1"],
    ["example.com:443/x", "https://example.com/x"],
    ["localhost:3000", "https://localhost:3000/"],
    ["localhost:3000/a", "https://localhost:3000/a"],
    ["127.0.0.1:3000/a", "https://127.0.0.1:3000/a"],
    ["[::1]:3000/a", "https://[::1]:3000/a"],
  ])("reads a host and port typed without a scheme: %s", (url, key) => {
    expect(normalizeLinkUrl(url)).toBe(key);
  });

  test.each([
    "javascript:alert(1)", "JavaScript:1", "javascript:1/2", "data:text/html,hi", "data:1", "mailto:me@example.com",
    "mailto:123", "tel:+15551234", "tel:911", "tel:5551234", "sms:12345", "file:///etc/hosts", "file:80", "ftp://example.com:21/",
    "chrome://settings", "about:blank", "example.com:99999/x", "example.com:80@evil.example/x", "example.com:abc/x",
  ])("refuses an address that is not a web page: %s", (url) => {
    expect(normalizeLinkUrl(url)).toBeNull();
  });
});

describe("captureCollectionConflict", () => {
  test("asks only when the existing link is already filed elsewhere", () => {
    expect(captureCollectionConflict(null, "Work")).toBe(false);
    expect(captureCollectionConflict("Reading", "Reading")).toBe(false);
    expect(captureCollectionConflict("Reading", "Work")).toBe(true);
    expect(captureCollectionConflict("Reading", null)).toBe(true);
  });
});

describe("captureTagConflict", () => {
  test("asks only when both sides have tags and they differ", () => {
    expect(captureTagConflict([], ["work"])).toBe(false);
    expect(captureTagConflict(["work"], [])).toBe(false);
    expect(captureTagConflict(["work"], ["work"])).toBe(false);
    expect(captureTagConflict(["work"], ["later"])).toBe(true);
    expect(captureTagConflict(["work"], ["work", "later"])).toBe(true);
  });
});
