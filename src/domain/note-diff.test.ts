import { describe, expect, it } from "vitest";
import { diffLines, noteLines } from "./note-diff";

describe("diffLines", () => {
  it("shows an append as same lines followed by added lines", () => {
    const diff = diffLines("# Plan\n- one", "# Plan\n- one\n\n## Update\n- two");
    expect(diff.rows.map((row) => row.kind)).toEqual(["same", "same", "added", "added", "added"]);
    expect(diff.rows[2]).toEqual({ kind: "added", after: "", afterLine: 3 });
    expect(diff.rows[4]).toEqual({ kind: "added", after: "- two", afterLine: 5 });
    expect(diff).toMatchObject({ added: 3, removed: 0 });
  });

  it("pairs a replaced line as a changed row", () => {
    const diff = diffLines("a\nb\nc", "a\nB\nc");
    expect(diff.rows).toEqual([
      { kind: "same", before: "a", after: "a", beforeLine: 1, afterLine: 1 },
      { kind: "changed", before: "b", after: "B", beforeLine: 2, afterLine: 2 },
      { kind: "same", before: "c", after: "c", beforeLine: 3, afterLine: 3 },
    ]);
    expect(diff).toMatchObject({ added: 1, removed: 1 });
  });

  it("pairs as many lines as both sides have and leaves the rest removed or added", () => {
    const diff = diffLines("a\nx\ny\nz\nb", "a\nX\nb");
    expect(diff.rows.map((row) => row.kind)).toEqual(["same", "changed", "removed", "removed", "same"]);
    expect(diff).toMatchObject({ added: 1, removed: 3 });
  });

  it("treats an empty note as no lines", () => {
    expect(noteLines("")).toEqual([]);
    const diff = diffLines("", "first\nsecond");
    expect(diff.rows).toEqual([
      { kind: "added", after: "first", afterLine: 1 },
      { kind: "added", after: "second", afterLine: 2 },
    ]);
    expect(diffLines("gone", "").rows).toEqual([{ kind: "removed", before: "gone", beforeLine: 1 }]);
  });

  it("reports no changes for identical notes", () => {
    const diff = diffLines("same\ntext", "same\ntext");
    expect(diff.rows.every((row) => row.kind === "same")).toBe(true);
    expect(diff).toMatchObject({ added: 0, removed: 0 });
    expect(diffLines("", "")).toEqual({ rows: [], added: 0, removed: 0 });
  });

  it("treats Windows line endings like Unix ones", () => {
    expect(diffLines("a\r\nb", "a\nb")).toMatchObject({ added: 0, removed: 0 });
  });

  it("finds common lines in the middle of an edit", () => {
    const diff = diffLines("start\nkeep 1\nold\nkeep 2\nend", "start\nnew\nkeep 1\nkeep 2\nmore\nend");
    expect(diff.rows.map((row) => row.kind)).toEqual(["same", "added", "same", "removed", "same", "added", "same"]);
  });

  it("diffs long notes and keeps the line numbers right", () => {
    const lines = Array.from({ length: 3000 }, (_, index) => `line ${index + 1}`);
    const edited = [...lines];
    edited[1499] = "line 1500, edited";
    edited.push("", "## Update", "added at the end");
    const diff = diffLines(lines.join("\n"), edited.join("\n"));
    expect(diff.rows).toHaveLength(3003);
    expect(diff.rows[1499]).toEqual({ kind: "changed", before: "line 1500", after: "line 1500, edited", beforeLine: 1500, afterLine: 1500 });
    expect(diff.rows.at(-1)).toEqual({ kind: "added", after: "added at the end", afterLine: 3003 });
    expect(diff).toMatchObject({ added: 4, removed: 1 });
  });

  it("falls back to one replaced block when the changed middle is too large to search", () => {
    const before = Array.from({ length: 2500 }, (_, index) => `a${index}`).join("\n");
    const after = Array.from({ length: 2500 }, (_, index) => `b${index}`).join("\n");
    const diff = diffLines(before, after);
    expect(diff.rows).toHaveLength(2500);
    expect(diff.rows.every((row) => row.kind === "changed")).toBe(true);
  });
});
