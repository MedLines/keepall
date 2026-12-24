import { expect, test } from "vitest";
import { addEntries, fileEntry, joinHistories, parseTextHistory, replacedEntries, replacedVersions, TEXT_HISTORY_LIMIT, versionEntry, wholeEntry } from "./text-history";

const JOIN = "\n\n---\n\n";
const entries = (count: number, name = "text") => Array.from({ length: count }, (_, index) => versionEntry(`${name} ${index}`));

test("an entry is 11 characters, ignores line breaks and outer spaces, and differs by text and kind", () => {
  const many = entries(20_000);
  expect(new Set(many).size).toBe(many.length);
  for (const entry of many) expect(entry).toMatch(/^[0-9a-z]{11}$/);
  expect(versionEntry(" One\r\nTwo\n")).toBe(versionEntry("One\nTwo"));
  expect(new Set([versionEntry("a"), wholeEntry("a"), fileEntry("a"), versionEntry("A")]).size).toBe(4);
  // Stored lists hold these: another result would make every list useless.
  expect([versionEntry(""), versionEntry("Buy milk"), wholeEntry("Buy milk"), fileEntry("abc")]).toMatchInlineSnapshot(`
    [
      "249qmqdqu4d",
      "17tmwe77vd8",
      "0xosjiq48jf",
      "04pm3ovw02p",
    ]
  `);
});

test("a replaced text records the versions it loses, and nothing for what stays", () => {
  expect(replacedEntries("Same", " Same\r\n")).toEqual([]);
  expect(replacedEntries("Old", "New")).toEqual([versionEntry("Old")]);
  expect(replacedEntries("", "New")).toEqual([versionEntry("")]);
  expect(replacedEntries(`A${JOIN}B`, `A2${JOIN}B`)).toEqual([versionEntry("A")]);
  expect(replacedEntries("A", `B${JOIN}A`)).toEqual([]);
  const long = Array.from({ length: 30 }, (_, index) => `Part ${index}`).join(JOIN);
  expect(replacedEntries(long, "New")).toEqual([wholeEntry(long)]);
  expect(replacedVersions([wholeEntry(long)], long).size).toBe(30);
  expect([...replacedVersions([versionEntry("A")], `A${JOIN}B`)]).toEqual(["A"]);
});

test("a list from a backup is cut to size, and what is damaged is left out", () => {
  for (const raw of [undefined, null, "text", 5, {}, [], [1, null, {}, "short", "UPPERCASE!!", "x".repeat(1_000_000)]]) expect(parseTextHistory(raw)).toEqual({});
  const [good, other] = entries(2);
  expect(parseTextHistory([good, 7, good, other])).toEqual({ earlierTexts: [good, other] });
  expect(parseTextHistory(entries(1000)).earlierTexts).toEqual(entries(1000).slice(-TEXT_HISTORY_LIMIT));
});

test("lists join without growing past the limit, and joining again changes nothing", () => {
  for (const [mine, theirs] of [[3, 4], [50, 0], [0, 50], [50, 50], [50, 3], [20, 50], [40, 20]]) {
    const joined = joinHistories(entries(mine, "mine"), entries(theirs, "theirs"));
    expect(joined.length).toBeLessThanOrEqual(TEXT_HISTORY_LIMIT);
    expect(joinHistories(joined, entries(theirs, "theirs"))).toEqual(joined);
    // The latest entries of each side matter most.
    for (const entry of [...entries(mine, "mine").slice(-20), ...entries(theirs, "theirs").slice(-20)]) expect(joined).toContain(entry);
  }
  const full = entries(TEXT_HISTORY_LIMIT);
  expect(addEntries(full, [full[3]])).toEqual(full);
  expect(addEntries(full, ["new"])).toEqual([...full.slice(1), "new"]);
});
