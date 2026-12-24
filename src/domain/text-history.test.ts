import { expect, test } from "vitest";
import {
  fileEntry, gaveWay, historyAfterMerge, historyAfterSave, isPutBack, parseTextHistory, TEXT_HISTORY_LIMIT, versionEntry, wholeEntry,
} from "./text-history";

const JOIN = "\n\n---\n\n";
const entries = (count: number, name = "text") => Array.from({ length: count }, (_, index) => versionEntry(`${name} ${index}`));
/** The list after an item went through these texts, one save each. */
const listAfter = (...texts: string[]) => texts.slice(1).reduce<string[]>((list, text, index) => historyAfterSave(list, undefined, { text: texts[index] }, { text }), []);
const side = (text: string, earlierTexts: string[] = []) => ({ text, earlierTexts });
const givesWay = (mine: ReturnType<typeof side>, theirs: ReturnType<typeof side>) => gaveWay(mine, theirs).versions;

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

test("a save records the versions it replaces, and nothing for what stays or was empty", () => {
  expect(listAfter("Same", " Same\r\n")).toEqual([]);
  expect(listAfter("", "New")).toEqual([]);
  expect(listAfter("Old", "New")).toEqual([versionEntry("Old")]);
  expect(listAfter(`A${JOIN}B`, `A2${JOIN}B`)).toEqual([versionEntry("A")]);
  expect(listAfter("A", `B${JOIN}A`)).toEqual([]);
  expect(historyAfterSave([], undefined, { text: "Note", file: "one" }, { text: "Note", file: "two" })).toEqual([fileEntry("one")]);
});

test("a text that is put back is a new writing, which only its own deletion replaces", () => {
  const back = listAfter("A", "B", "A");
  expect(back).toEqual([versionEntry("A"), versionEntry("B"), expect.stringMatching(new RegExp(`^${versionEntry("A")}:[0-9a-z]{11}$`))]);
  expect(givesWay(side("A", back), side("B", listAfter("A", "B")))).toEqual([]);
  expect(givesWay(side("B", listAfter("A", "B")), side("A", back))).toEqual(["B"]);

  const again = historyAfterSave(back, undefined, { text: "A" }, { text: "B" });
  expect(givesWay(side("A", back), side("B", again))).toEqual(["A"]);
  // Another device put it back too: that writing is not the one deleted here.
  expect(givesWay(side("A", listAfter("A", "B", "A")), side("B", again))).toEqual([]);
  expect(back.filter(isPutBack)).toHaveLength(1);
});

test("a merge keeps the writings of what stays, so the result can still be deleted everywhere", () => {
  const [one, two] = [listAfter("A", "B", "A"), listAfter("A", "B", "A")];
  const merged = historyAfterMerge(side("A", one), side("A", two), { text: "A" });
  expect(merged.filter(isPutBack)).toHaveLength(2);
  const deleted = historyAfterSave(merged, undefined, { text: "A" }, { text: "C" });
  for (const list of [one, two, merged]) expect(givesWay(side("A", list), side("C", deleted))).toEqual(["A"]);
});

test("a text whose list lost its writing is never given up", () => {
  const cut = listAfter("A", "B", "A").filter((entry) => !isPutBack(entry));
  expect(givesWay(side("A", cut), side("C", listAfter("A", "C")))).toEqual([]);
});

test("losing many versions at once records the whole text", () => {
  const long = Array.from({ length: 30 }, (_, index) => `Part ${index}`).join(JOIN);
  const cleared = listAfter(long, "New");
  expect(cleared.filter((entry) => !isPutBack(entry))).toEqual([expect.any(String), wholeEntry(long)]);
  expect(givesWay(side(long), side("New", cleared))).toHaveLength(30);
  expect(givesWay(side(`${long}!`), side("New", cleared))).toEqual([]);
  // Put back whole, or in part: neither gives way to that deletion, or to a part deleted elsewhere.
  expect(givesWay(side(long, historyAfterSave(cleared, undefined, { text: "New" }, { text: long })), side("New", cleared))).toEqual([]);
  const part = historyAfterSave(cleared, undefined, { text: "New" }, { text: `New${JOIN}Part 3` });
  expect(givesWay(side(`New${JOIN}Part 3`, part), side("New", listAfter("Part 3", "New")))).toEqual([]);
});

test("a list from a backup is cut to size, and what is damaged is left out", () => {
  for (const raw of [undefined, null, "text", 5, {}, [], [1, null, {}, "short", "UPPERCASE!!", "x".repeat(1_000_000), "0:1", "x".repeat(23)]]) expect(parseTextHistory(raw)).toEqual({});
  const [good, other] = entries(2);
  expect(parseTextHistory([good, 7, good, other])).toEqual({ earlierTexts: [good, other] });
  const { earlierTexts } = parseTextHistory(entries(1000));
  expect(earlierTexts!.slice(-TEXT_HISTORY_LIMIT)).toEqual(entries(1000).slice(-TEXT_HISTORY_LIMIT));
  expect(earlierTexts!.length).toBeLessThanOrEqual(TEXT_HISTORY_LIMIT + 1);
  for (const list of [listAfter("A", "B", "A"), earlierTexts!]) expect(parseTextHistory(list)).toEqual({ earlierTexts: list });
  expect(parseTextHistory(Array.from({ length: 5_000 }, (_, index) => `${good}:${versionEntry(String(index))}`)).earlierTexts!.length).toBeLessThanOrEqual(TEXT_HISTORY_LIMIT + 201);
});

test("lists join without growing past the limit, and joining again changes nothing", () => {
  const join = (a: string[], b: string[]) => historyAfterMerge(side("Same", a), side("Same", b), { text: "Same" });
  for (const [mine, theirs] of [[3, 4], [100, 0], [0, 100], [100, 100], [100, 3], [40, 100], [80, 40]]) {
    const joined = join(entries(mine, "mine"), entries(theirs, "theirs"));
    expect(joined.length).toBeLessThanOrEqual(TEXT_HISTORY_LIMIT + 1);
    expect(join(joined, entries(theirs, "theirs"))).toEqual(joined);
    // The latest entries of each side matter most.
    for (const entry of [...entries(mine, "mine").slice(-40), ...entries(theirs, "theirs").slice(-40)]) expect(joined).toContain(entry);
  }
});

test("a text that is deleted again moves to the end of the list, so it isn't the first to be cut", () => {
  const texts = ["A", "B", "A", ...Array.from({ length: 5 }, (_, index) => `Text ${index}`)];
  const list = listAfter(...texts);
  expect(list.indexOf(versionEntry("A"))).toBeGreaterThan(list.indexOf(versionEntry("B")));
});
