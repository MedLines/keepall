import type { SaveSource, SaveSourceWindow } from "@/domain/product-analytics";

/**
 * Where new items came from, kept in localStorage so the tab that reports a save can read what another tab,
 * or the extension bridge, recorded. Only item ids, a source and times; no content. Safe to import from
 * /extension-bridge: it loads no analytics code.
 */
const STORAGE_KEY = "keepall:analytics-save-sources";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_MARKS = 500;
const MAX_OPEN_MS = 60 * 60 * 1000;

type Stored = {
  marks: Record<string, { source: SaveSource; at: number }>;
  windows: (SaveSourceWindow & { id: string })[];
};

function read(): Stored {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Stored | null;
    if (parsed && typeof parsed.marks === "object" && Array.isArray(parsed.windows)) return parsed;
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  return { marks: {}, windows: [] };
}

function write(stored: Stored, now: number) {
  const cutoff = now - KEEP_MS;
  const marks = Object.entries(stored.marks)
    .filter(([, mark]) => mark.at >= cutoff)
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, MAX_MARKS);
  const windows = stored.windows
    // A window left open by a closed tab ends an hour after it started, so it can't claim later saves.
    .map((window) => (window.end === null && now - window.start > MAX_OPEN_MS ? { ...window, end: window.start + MAX_OPEN_MS } : window))
    .filter((window) => (window.end ?? now) >= cutoff);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ marks: Object.fromEntries(marks), windows }));
  } catch {
    // Storage full or blocked: those saves are reported as "unknown".
  }
}

/** Records the source of items whose ids the saving code knows. */
export function markSavedItems(ids: readonly string[], source: SaveSource, now = Date.now()): void {
  if (ids.length === 0) return;
  const stored = read();
  for (const id of ids) stored.marks[id] = { source, at: now };
  write(stored, now);
}

/** Starts a window in which new items count as `source`, for saves whose ids are not known. Call the result to end it. */
export function openSaveSourceWindow(source: SaveSource, now = Date.now()): () => void {
  const id = crypto.randomUUID();
  const stored = read();
  stored.windows.push({ id, source, start: now, end: null });
  write(stored, now);
  return () => {
    const latest = read();
    const end = Date.now();
    latest.windows = latest.windows.map((window) => (window.id === id ? { ...window, end } : window));
    write(latest, end);
  };
}

export function readSaveSourceHints(now = Date.now()): { marks: Map<string, SaveSource>; windows: SaveSourceWindow[] } {
  const stored = read();
  return {
    marks: new Map(Object.entries(stored.marks).map(([id, mark]) => [id, mark.source])),
    windows: stored.windows.map(({ source, start, end }) => ({
      source, start, end: end === null && now - start > MAX_OPEN_MS ? start + MAX_OPEN_MS : end,
    })),
  };
}
