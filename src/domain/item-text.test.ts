import { expect, test } from "vitest";
import { ItemConflictError, mergeItemText, type ItemText } from "./item-text";

const base: ItemText = { title: "Title", url: "https://example.com/", notes: { content: "Notes", format: "plain" }, content: "One\nTwo" };

function newerOf(mine: Partial<ItemText>, stored: Partial<ItemText>) {
  try {
    return { merged: mergeItemText(base, { ...base, ...mine }, { ...base, ...stored }) };
  } catch (error) {
    if (error instanceof ItemConflictError) return { newer: error.newer };
    throw error;
  }
}

test("each field takes the side that changed it", () => {
  expect(newerOf({ title: "Mine" }, { notes: { content: "Theirs", format: "markdown" }, content: "Three" }))
    .toEqual({ merged: { ...base, title: "Mine", notes: { content: "Theirs", format: "markdown" }, content: "Three" } });
});

test("only the fields both sides changed are a conflict", () => {
  expect(newerOf({ title: "Mine", url: "https://mine.example/" }, { title: "Theirs", notes: { content: "Theirs", format: "plain" } }))
    .toEqual({ newer: { title: "Theirs" } });
});

test("the same change on both sides, spacing and Windows line breaks are no conflict", () => {
  expect(newerOf({ title: "Same " }, { title: "Same" })).toHaveProperty("merged");
  expect(newerOf({ content: "Mine" }, { content: "One\r\nTwo" })).toHaveProperty("merged.content", "Mine");
  expect(newerOf({ notes: { content: "Notes\n", format: "plain" } }, { notes: { content: "Theirs", format: "plain" } })).toHaveProperty("merged.notes.content", "Theirs");
});

test("a changed format counts with its notes", () => {
  const theirs = { content: "Theirs", format: "plain" } as const;
  expect(newerOf({ notes: { content: "Notes", format: "markdown" } }, { notes: theirs })).toEqual({ newer: { notes: theirs } });
});

test("a field emptied elsewhere has nothing to lose, so the edit is saved", () => {
  expect(newerOf({ title: "Mine", notes: { content: "Mine", format: "plain" } }, { title: "", notes: { content: "", format: "plain" } }))
    .toHaveProperty("merged", { ...base, title: "Mine", notes: { content: "Mine", format: "plain" } });
});
