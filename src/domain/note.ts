export type NoteItem = {
  id: string;
  type: "note";
  title: string;
  content: string;
  /** Missing on older and plain-text notes. */
  format?: "markdown";
  tagIds: string[];
  collectionIds: string[];
  createdAt: number;
  updatedAt: number;
  /** Present while the item is in Trash. */
  deletedAt?: number;
};

export type CreateNoteInput = {
  title?: string;
  content: string;
  format?: "plain" | "markdown";
};

/** A note's text as it was read: what an edit starts from. */
export type NoteText = { content: string; format?: "plain" | "markdown" };

const NOTE_IMAGE_LINE = /^!\[([^\]\n]*)\]\(keepall-image:([A-Za-z0-9_-]+)\)$/;

export function parseNoteImageLine(line: string): { alt: string; assetId: string } | null {
  const match = line.trim().match(NOTE_IMAGE_LINE);
  return match ? { alt: match[1], assetId: match[2] } : null;
}

export function noteImageMarkers(content: string): { alt: string; assetId: string }[] {
  return content.split(/\r?\n/)
    .map(parseNoteImageLine)
    .filter((marker): marker is { alt: string; assetId: string } => marker !== null);
}

export function noteImageAssetIds(content: string): string[] {
  return [...new Set(noteImageMarkers(content).map((marker) => marker.assetId))];
}

// A GitHub task item read from where its list item starts: optional indent and blockquote marks (so a line
// start also works), the list marker, then `[ ]`, `[x]` or `[X]` followed by whitespace. The box may sit on
// the next line when the marker line is otherwise empty.
const NOTE_TASK_MARKER = /[ \t]*(?:>[ \t]?)*[ \t]*(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|[ \t]*\r?\n(?:[ \t]*>)*[ \t]*)\[([ xX])\](?=\s)/y;

/** Flips the task box of the list item that starts at `offset`; any other text comes back unchanged. */
export function toggleNoteTaskAt(content: string, offset: number): string {
  if (!Number.isInteger(offset) || offset < 0 || offset >= content.length) return content;
  const marker = new RegExp(NOTE_TASK_MARKER);
  marker.lastIndex = offset;
  const match = marker.exec(content);
  if (!match) return content;
  const box = match.index + match[0].length - 2;
  return `${content.slice(0, box)}${match[1] === " " ? "x" : " "}${content.slice(box + 1)}`;
}

const TASK_BOX = /^\[[ xX]\]$/;

/**
 * Repeats one task tick, given as the text before and after it, on newer text. Returns null unless the task's
 * line appears exactly once in both texts, box aside, so a tick never lands on another task.
 */
export function reapplyNoteTaskToggle(before: string, after: string, latest: string): string | null {
  let box = 0;
  while (box < before.length && before[box] === after[box]) box += 1;
  if (before.slice(box + 1) !== after.slice(box + 1) || !TASK_BOX.test(before.slice(box - 1, box + 2)) || !TASK_BOX.test(after.slice(box - 1, box + 2))) return null;

  const column = box - (before.lastIndexOf("\n", box) + 1);
  const lineStart = before.slice(box - column, box);
  const lineEnd = before.slice(box + 1).split(/\r?\n/, 1)[0];
  // Where this task's box sits in a text: every line that matches apart from the box itself.
  const boxesIn = (text: string) => {
    const boxes: number[] = [];
    let offset = 0;
    for (const raw of text.split("\n")) {
      const line = raw.replace(/\r$/, "");
      if (line.slice(0, column) === lineStart && line.slice(column + 1) === lineEnd && /[ xX]/.test(line.charAt(column))) boxes.push(offset + column);
      offset += raw.length + 1;
    }
    return boxes;
  };
  const matches = boxesIn(latest);
  if (matches.length !== 1 || boxesIn(before).length !== 1) return null;
  const at = matches[0];
  if ((latest[at] === " ") === (after[box] === " ")) return latest;
  return `${latest.slice(0, at)}${after[box]}${latest.slice(at + 1)}`;
}

export function removeNoteImageMarkerAt(content: string, markerIndex: number): string {
  const lines = content.split(/\r?\n/);
  let seen = 0;
  const lineIndex = lines.findIndex((line) => {
    if (!parseNoteImageLine(line)) return false;
    return seen++ === markerIndex;
  });
  if (lineIndex < 0) return content;

  lines.splice(lineIndex, 1);
  if (lines[lineIndex - 1]?.trim() === "" && lines[lineIndex]?.trim() === "") {
    lines.splice(lineIndex, 1);
  } else if (lineIndex === 0 && lines[0]?.trim() === "") {
    lines.shift();
  } else if (lineIndex === lines.length && lines.at(-1)?.trim() === "") {
    lines.pop();
  }
  return lines.join("\n");
}

export function insertNoteImageMarker(
  content: string,
  start: number,
  end: number,
  assetId: string,
): string {
  const before = content.slice(0, start).replace(/\n*$/, "");
  const after = content.slice(end).replace(/^\n*/, "");
  return [before, `![Image](keepall-image:${assetId})`, after]
    .filter(Boolean)
    .join("\n\n");
}

export function replaceNoteImageAssetIds(
  content: string,
  ids: Map<string, string>,
): string {
  return content.split(/\r?\n/).map((line) => {
    const match = line.trim().match(NOTE_IMAGE_LINE);
    const nextId = match && ids.get(match[2]);
    return nextId ? line.replace(`keepall-image:${match[2]}`, `keepall-image:${nextId}`) : line;
  }).join("\n");
}

/**
 * Turns the image lines whose picture `isMissing` into links, `[Chart](keepall-image:…)`: the words stay, and the note
 * no longer needs the picture. A note that needs one that isn't stored stops every backup.
 */
export function unlinkMissingNoteImages(content: string, isMissing: (assetId: string) => boolean): string {
  return content.split("\n").map((line) => {
    const image = parseNoteImageLine(line);
    return image && isMissing(image.assetId) ? line.replace("![", "[") : line;
  }).join("\n");
}

function titleLineIndex(note: NoteItem): number {
  return note.content.split(/\r?\n/).findIndex((line) =>
    Boolean(line.trim()) && !NOTE_IMAGE_LINE.test(line.trim()),
  );
}

/** Whether two readings of a note hold the same text. Saving turns Windows line breaks into plain ones, so those don't count. */
export function sameNoteText(a: NoteText, b: NoteText): boolean {
  return (a.format === "markdown") === (b.format === "markdown") &&
    a.content.replaceAll("\r\n", "\n") === b.content.replaceAll("\r\n", "\n");
}

/** One text that holds both versions whole, with a line between them. */
export function joinNoteVersions(mine: string, newer: string): string {
  return `${mine.trimEnd()}\n\n---\n\n${newer}`;
}

/** A save was based on text that is no longer the stored text; nothing was written. */
export class NoteConflictError extends Error {
  constructor(readonly stored: NoteItem) {
    super("This note changed since it was read");
    this.name = "NoteConflictError";
  }
}

/** A save used an image that is no longer stored, such as one removed from the note elsewhere; nothing was written. */
export class NoteImageMissingError extends Error {
  constructor(readonly assetId: string) {
    super("Note image is missing");
    this.name = "NoteImageMissingError";
  }
}

export class NoteValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoteValidationError";
  }
}

export function buildNote(
  input: CreateNoteInput,
  options?: { id?: string; now?: number },
): NoteItem {
  const content = input.format === "markdown" ? input.content : input.content.trim();

  if (!content.trim()) {
    throw new NoteValidationError("Note content is required");
  }

  const now = options?.now ?? Date.now();

  return {
    id: options?.id ?? crypto.randomUUID(),
    type: "note",
    title: (input.title ?? "").trim(),
    content,
    ...(input.format === "markdown" ? { format: "markdown" as const } : {}),
    tagIds: [],
    collectionIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function applyNoteEdit(
  note: NoteItem,
  input: { content: string; format?: "plain" | "markdown" },
  options?: { now?: number },
): NoteItem {
  const format = input.format ?? (note.format === "markdown" ? "markdown" : "plain");
  const content = format === "markdown" ? input.content : input.content.trim();

  if (!content.trim()) {
    throw new NoteValidationError("Note content is required");
  }

  const next: NoteItem = {
    ...note,
    content,
    updatedAt: options?.now ?? Date.now(),
  };
  if (format === "markdown") {
    next.format = "markdown";
  } else {
    delete next.format;
  }
  return next;
}

export function noteListTitle(note: NoteItem): string {
  if (note.title) return note.title;
  const firstLine = note.content.split(/\r?\n/)[titleLineIndex(note)]?.trim() ?? "";
  if (note.format === "markdown" && /^(?:```|~~~|---+$)/.test(firstLine)) return "Untitled note";
  const readable = note.format === "markdown"
    ? firstLine.replace(/^#{1,6}\s+/, "").replace(/^[-*+]\s+(?:\[[ xX]\]\s*)?/, "").replace(/[`*_~]/g, "").trim()
    : firstLine;
  if (!readable || /^```|^---+$/.test(readable)) return "Untitled note";
  if (readable.length <= 64) return readable;
  const cutoff = readable.slice(0, 63).lastIndexOf(" ");
  return `${readable.slice(0, cutoff > 40 ? cutoff : 63).trimEnd()}…`;
}

/** An inferred display title is shown once, above the reading body. */
export function noteReadingBody(note: NoteItem): string {
  if (note.title || noteListTitle(note) === "Untitled note") return note.content;
  const lines = note.content.split(/\r?\n/);
  lines.splice(titleLineIndex(note), 1);
  return lines.join("\n").trimStart();
}
