/**
 * A line diff of two versions of a note, laid out for a side-by-side view: every row holds the line on each side,
 * and a run of removed lines next to a run of added lines pairs up as changed rows.
 */
export type NoteDiffRow =
  | { kind: "same"; before: string; after: string; beforeLine: number; afterLine: number }
  | { kind: "changed"; before: string; after: string; beforeLine: number; afterLine: number }
  | { kind: "removed"; before: string; beforeLine: number }
  | { kind: "added"; after: string; afterLine: number };

export type NoteDiff = {
  rows: NoteDiffRow[];
  /** Lines only in the new version, counting both sides of a changed row. */
  added: number;
  /** Lines only in the old version, counting both sides of a changed row. */
  removed: number;
};

/** Above this many cells the middle of the diff isn't searched for common lines; it shows as one replaced block. */
const MAX_CELLS = 4_000_000;

export function noteLines(text: string): string[] {
  return text === "" ? [] : text.split(/\r?\n/);
}

type Op = { kind: "same"; a: number; b: number } | { kind: "removed"; a: number } | { kind: "added"; b: number };

/** Longest common subsequence of two line lists, as edit operations in order. */
function lcsOps(a: readonly string[], b: readonly string[], offsetA: number, offsetB: number): Op[] {
  const n = a.length;
  const m = b.length;
  if (!n || !m || n * m > MAX_CELLS) {
    return [...a.map((_, index) => ({ kind: "removed", a: offsetA + index }) as Op), ...b.map((_, index) => ({ kind: "added", b: offsetB + index }) as Op)];
  }
  // lengths[i * (m + 1) + j] = LCS of a[i..] and b[j..].
  const width = m + 1;
  const lengths = new Uint32Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      lengths[i * width + j] = a[i] === b[j] ? lengths[(i + 1) * width + j + 1] + 1 : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ kind: "same", a: offsetA + i, b: offsetB + j });
      i += 1; j += 1;
    } else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) {
      ops.push({ kind: "removed", a: offsetA + i });
      i += 1;
    } else {
      ops.push({ kind: "added", b: offsetB + j });
      j += 1;
    }
  }
  for (; i < n; i += 1) ops.push({ kind: "removed", a: offsetA + i });
  for (; j < m; j += 1) ops.push({ kind: "added", b: offsetB + j });
  return ops;
}

/** Diffs two texts line by line. Line numbers start at 1. */
export function diffLines(before: string, after: string): NoteDiff {
  const a = noteLines(before);
  const b = noteLines(after);
  // Appends and small edits share most lines at both ends; only the middle needs searching.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA -= 1; endB -= 1; }

  const ops: Op[] = [];
  for (let index = 0; index < start; index += 1) ops.push({ kind: "same", a: index, b: index });
  ops.push(...lcsOps(a.slice(start, endA), b.slice(start, endB), start, start));
  for (let offset = 0; offset < a.length - endA; offset += 1) ops.push({ kind: "same", a: endA + offset, b: endB + offset });

  const rows: NoteDiffRow[] = [];
  let added = 0;
  let removed = 0;
  let removedRun: number[] = [];
  let addedRun: number[] = [];
  const flush = () => {
    const paired = Math.min(removedRun.length, addedRun.length);
    for (let index = 0; index < paired; index += 1) {
      rows.push({ kind: "changed", before: a[removedRun[index]], after: b[addedRun[index]], beforeLine: removedRun[index] + 1, afterLine: addedRun[index] + 1 });
    }
    for (const line of removedRun.slice(paired)) rows.push({ kind: "removed", before: a[line], beforeLine: line + 1 });
    for (const line of addedRun.slice(paired)) rows.push({ kind: "added", after: b[line], afterLine: line + 1 });
    removed += removedRun.length;
    added += addedRun.length;
    removedRun = [];
    addedRun = [];
  };
  for (const op of ops) {
    if (op.kind === "removed") removedRun.push(op.a);
    else if (op.kind === "added") addedRun.push(op.b);
    else {
      flush();
      rows.push({ kind: "same", before: a[op.a], after: b[op.b], beforeLine: op.a + 1, afterLine: op.b + 1 });
    }
  }
  flush();
  return { rows, added, removed };
}
