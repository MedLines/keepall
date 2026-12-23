import { describe, expect, test } from "vitest";
import {
  BookmarksHtmlParseError,
  formatSkippedBookmarksLog,
  parseBookmarksHtml,
  shouldApplyHtmlCollection,
} from "./bookmarks-html";

const SAMPLE = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><A HREF="https://example.com/" ADD_DATE="1">Root link</A>
  <DT><H3 ADD_DATE="2">Work</H3>
  <DL><p>
    <DT><A HREF="https://work.example/" ADD_DATE="3">Work link</A>
    <DT><H3 ADD_DATE="4">Design</H3>
    <DL><p>
      <DT><A HREF="https://design.example/" ADD_DATE="5" TAGS="inspo,ui">Design link</A>
    </DL><p>
  </DL><p>
</DL><p>`;

describe("parseBookmarksHtml", () => {
  test("extracts root, nested, and leaf folder names", () => {
    expect(parseBookmarksHtml(SAMPLE)).toEqual([
      {
        url: "https://example.com/",
        title: "Root link",
        tagNames: [],
        leafCollectionName: null,
      },
      {
        url: "https://work.example/",
        title: "Work link",
        tagNames: [],
        leafCollectionName: "Work",
      },
      {
        url: "https://design.example/",
        title: "Design link",
        tagNames: ["inspo", "ui"],
        leafCollectionName: "Design",
      },
    ]);
  });

  test("rejects empty or non-bookmark HTML", () => {
    expect(() => parseBookmarksHtml("")).toThrow(BookmarksHtmlParseError);
    expect(() => parseBookmarksHtml("<html><body>nope</body></html>")).toThrow(
      BookmarksHtmlParseError,
    );
  });
});

describe("entities in a bookmarks file", () => {
  const parseOne = (attributes: string, title = "Title") => parseBookmarksHtml(`<DL><p><DT><A ${attributes}>${title}</A></DL><p>`)[0];

  test.each([
    ["https://s.com/?a=1&amp;b=2", "https://s.com/?a=1&b=2"],
    ["https://s.com/?a=1&AMP;b=2", "https://s.com/?a=1&b=2"],
    ["https://s.com/?a=1&#38;b=2&#x26;c=3&#X26;d=4", "https://s.com/?a=1&b=2&c=3&d=4"],
    ["https://s.com/?q=&quot;x&quot;&lt;y&gt;&#39;z&apos;", "https://s.com/?q=\"x\"<y>'z'"],
    ["https://s.com/&#233;&#x1F600;&#x10FFFF;", "https://s.com/\u00e9\u{1F600}\u{10FFFF}"],
    // Decoded once: what was escaped twice stays escaped once.
    ["https://s.com/?a=1&amp;amp;b=2", "https://s.com/?a=1&amp;b=2"],
    ["https://s.com/?a=1&amp;lt;b", "https://s.com/?a=1&lt;b"],
    ["https://s.com/?a=1&#38;amp;b", "https://s.com/?a=1&amp;b"],
    ["https://s.com/?a=1&amp;#39;b", "https://s.com/?a=1&#39;b"],
  ])("decodes an address once: %s", (href, url) => {
    expect(parseOne(`HREF="${href}"`).url).toBe(url);
  });

  // Chrome and Firefox write a query as it is, without escaping its "&".
  test.each([
    "https://s.com/?a=1&b=2",
    "https://s.com/?a=1&copy=1&lt=5&gt=6&amp=7&quot=8",
    "https://s.com/?a=1&#section",
    "https://s.com/?a=1&#38",
    "https://s.com/?a=1&",
    // Not a character: left as written.
    "https://s.com/&#0;&#x0;",
    "https://s.com/&#xD800;&#57343;",
    "https://s.com/&#x110000;&#99999999999999999999999;",
    "https://s.com/&#;&#x;&#xZZ;",
  ])("leaves an address as written: %s", (href) => {
    expect(parseOne(`HREF="${href}"`).url).toBe(href);
  });

  test("decodes tags, titles and folder names once", () => {
    expect(parseOne('HREF="https://s.com/" TAGS="R&amp;D,caf&#233;,a&amp;amp;b,x&y"', "Q&amp;A &amp;lt;b&amp;gt; &#x2014; end")).toMatchObject({
      tagNames: ["R&D", "caf\u00e9", "a&amp;b", "x&y"],
      title: "Q&A &lt;b&gt; \u2014 end",
    });
    expect(parseBookmarksHtml('<DL><p><DT><H3>R&amp;D &#8211; 1</H3><DL><p><DT><A HREF="https://s.com/">S</A></DL><p></DL><p>')[0].leafCollectionName)
      .toBe("R&D \u2013 1");
  });
});

describe("shouldApplyHtmlCollection", () => {
  test("always files new links when a folder exists", () => {
    expect(
      shouldApplyHtmlCollection("keep", {
        created: true,
        itemIsUnsorted: false,
        hasFolder: true,
      }),
    ).toBe(true);
  });

  test("respects policy on reuse", () => {
    const reuse = {
      created: false,
      itemIsUnsorted: false,
      hasFolder: true,
    };
    expect(shouldApplyHtmlCollection("keep", reuse)).toBe(false);
    expect(shouldApplyHtmlCollection("apply", reuse)).toBe(true);
    expect(
      shouldApplyHtmlCollection("unsorted-only", {
        ...reuse,
        itemIsUnsorted: true,
      }),
    ).toBe(true);
  });
});

describe("formatSkippedBookmarksLog", () => {
  test("lists skipped rows for download", () => {
    const text = formatSkippedBookmarksLog([
      { url: "javascript:void(0)", title: "Bad", reason: "Invalid URL" },
    ]);
    expect(text).toContain("Skipped bookmarks (1)");
    expect(text).toContain("javascript:void(0)");
    expect(text).toContain("Invalid URL");
  });
});
