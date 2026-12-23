import { describe, expect, test } from "vitest";
import { alternateItemId, mergeArticle, mergeGallery, mergeImageAnalysis, mergeWrittenText } from "./merge-content";

const plain = (text?: string) => ({ text });
const markdown = (text?: string) => ({ text, format: "markdown" as const });

describe("mergeWrittenText", () => {
  test.each([undefined, "", "  \n"])("an empty side (%j) never replaces a text", (empty) => {
    const text = markdown("Mine");
    expect(mergeWrittenText(plain(empty), text)).toBe(text);
    expect(mergeWrittenText(text, plain(empty))).toBe(text);
  });

  test("different texts keep the newer one first", () => {
    expect(mergeWrittenText(plain("New"), plain("Old"))).toEqual({ text: "New\n\n---\n\nOld" });
  });

  test("the joined text is Markdown when either part is", () => {
    const joined = { text: "New\n\n---\n\n- Old", format: "markdown" };
    expect(mergeWrittenText(plain("New"), markdown("- Old"))).toEqual(joined);
    expect(mergeWrittenText(markdown("New"), plain("- Old"))).toEqual(joined);
  });

  test("a text that holds the other one stays alone, with its own format", () => {
    const long = plain("Read chapter 2\nThen chapter 3");
    const short = markdown("Read chapter 2");
    expect(mergeWrittenText(long, short)).toBe(long);
    expect(mergeWrittenText(short, long)).toBe(long);
  });

  test("the same text with other line breaks or outer spaces is not repeated", () => {
    const newer = plain("One\nTwo");
    expect(mergeWrittenText(newer, plain("One\r\nTwo\n"))).toBe(newer);
  });

  test("part of a word does not count as holding the text", () => {
    expect(mergeWrittenText(plain("art"), plain("start here")).text).toBe("art\n\n---\n\nstart here");
    expect(mergeWrittenText(plain("été"), plain("répété")).text).toBe("été\n\n---\n\nrépété");
    expect(mergeWrittenText(plain("𝒜"), plain("𝒜𝒜")).text).toBe("𝒜\n\n---\n\n𝒜𝒜");
    const later = plain("start of the art");
    expect(mergeWrittenText(plain("art"), later)).toBe(later);
  });

  test("two libraries that joined the same texts in another order do not keep growing", () => {
    const here = mergeWrittenText(plain("A"), plain("B"));
    const there = mergeWrittenText(plain("B"), plain("A"));
    expect(mergeWrittenText(here, there)).toBe(here);
    expect(mergeWrittenText(there, here)).toBe(there);
    expect(mergeWrittenText(here, plain("B"))).toBe(here);
  });

  test("only the versions the newer text lacks are added, once", () => {
    const joined = (...versions: string[]) => plain(versions.join("\n\n---\n\n"));
    expect(mergeWrittenText(joined("A2", "B"), joined("A1", "B"))).toEqual(joined("A2", "B", "A1"));
    expect(mergeWrittenText(joined("A", "B"), joined("B", "C", "A"))).toEqual(joined("B", "C", "A"));
    expect(mergeWrittenText(joined("A", "B"), joined("B", "C", "D"))).toEqual(joined("A", "B", "C", "D"));
    expect(mergeWrittenText(plain("New"), plain("One\r\n\r\n---\r\n\r\nTwo"))).toEqual(plain("New\n\n---\n\nOne\r\n\r\n---\r\n\r\nTwo"));
  });

  test.each([
    ["one repeated letter", "a".repeat(400_000), "a".repeat(200_000)],
    ["a repeated letter with another start", "a".repeat(400_000), `b${"a".repeat(200_000)}`],
    ["repeated words", "word soup ".repeat(100_000), `${"word soup ".repeat(50_000)}end`],
    ["a very long text", "word soup ".repeat(2_000_000), `${"word soup ".repeat(1_000_000)}end`],
    ["thousands of versions", Array.from({ length: 5_000 }, (_, i) => `version ${i} here`).join("\n\n---\n\n"), Array.from({ length: 5_000 }, (_, i) => `edition ${i} here`).join("\n\n---\n\n")],
  ])("%s is compared quickly and nothing is lost", (_name, long, short) => {
    const started = performance.now();
    const merged = [mergeWrittenText(plain(long), plain(short)).text!, mergeWrittenText(plain(short), plain(long)).text!];
    // About 200 ms each on the main thread, with room for a busy test machine.
    expect(performance.now() - started).toBeLessThan(2_000);
    // `includes` would be as slow as the search this replaced, so look only at the ends.
    const holds = (text: string, part: string) => text.startsWith(part) || text.trimEnd().endsWith(part);
    for (const text of merged) expect([holds(text, long.trim()), holds(text, short.trim())]).toEqual([true, true]);
  });
});

test("mergeArticle keeps the only article, then the one captured last, then the newer side's", () => {
  const article = (capturedAt: number) => ({ title: "T", text: "Body", sourceUrl: "https://example.com/", capturedAt });
  const early = article(1);
  const late = article(2);
  expect(mergeArticle(undefined, early)).toBe(early);
  expect(mergeArticle(early, undefined)).toBe(early);
  expect(mergeArticle(undefined, undefined)).toBeUndefined();
  expect(mergeArticle(early, late)).toBe(late);
  expect(mergeArticle(late, early)).toBe(late);
  expect(mergeArticle(early, article(1))).toBe(early);
});

test("mergeGallery keeps the newer order and adds what only the older side has, by contents", () => {
  const keyOf = (id: string) => id.toLowerCase();
  expect(mergeGallery(["c", "a"], ["A", "b", "C"], keyOf)).toEqual(["c", "a", "b"]);
  expect(mergeGallery(["a"], ["a"], keyOf)).toEqual(["a"]);
});

test("mergeImageAnalysis follows the images and lets the newer side win each field", () => {
  const ocr = { text: "Hi", confidence: 90, language: "eng" as const, extractedAt: 1 };
  const keyOf = (id: string) => id.toLowerCase();
  expect(mergeImageAnalysis(["a", "b"], [{ assetId: "A", palette: ["#111111"] }], [
    { assetId: "a", palette: ["#222222"], ocr }, { assetId: "gone", ocr },
  ], keyOf)).toEqual([{ assetId: "a", palette: ["#111111"], ocr }]);
  expect(mergeImageAnalysis(["a"], undefined, [], keyOf)).toBeUndefined();
});

test("alternateItemId is stable, differs by item and purpose, and looks like any other item ID", () => {
  const ids = ["note", "link"].flatMap((type) => Array.from({ length: 500 }, (_, index) => alternateItemId(`item-${index}`, type)));
  expect(new Set(ids).size).toBe(1000);
  // Every part of the ID varies on its own, so all of its length helps to keep items apart.
  for (const part of [0, 24]) expect(new Set(ids.map((id) => id.slice(part, part + 8))).size).toBeGreaterThan(990);
  for (const id of ids) expect(id.slice(0, 8)).not.toBe(id.slice(28));
  expect(alternateItemId("item-1", "note")).toBe(alternateItemId("item-1", "note"));
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
