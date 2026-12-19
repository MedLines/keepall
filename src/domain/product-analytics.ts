import type { Item } from "./item";

/**
 * Product analytics rules. Events carry an item's type and counts, never its title, link, notes, files or
 * search terms. The event list and funnel live in docs/product-analytics.md.
 */
export type AnalyticsEventName =
  | "first_save_prompt_viewed" | "capture_opened" | "item_saved" | "items_imported" | "save_failed"
  | "import_completed" | "extension_store_clicked"
  | "search_used" | "item_opened" | "jump_palette_used"
  | "backup_folder_connected" | "backup_folder_turned_off" | "backup_exported" | "backup_failed"
  | "agent_connected" | "agent_review_decided" | "app_installed" | "library_summary" | "sample_items_added";

export type AnalyticsProperties = Record<string, string | number | boolean>;

export type AnalyticsEvent = {
  name: AnalyticsEventName;
  properties: AnalyticsProperties;
  /** When the item was saved, so a save the app notices later still lands at the right time. */
  timestamp: number;
};

/**
 * Where a new item came from. `app` is the save dialog (typing, pasting, dropping), `extension` is Keepall
 * Capture, `import` is bookmarks, file, image-folder and backup imports, `agent` is an AI agent's change.
 */
export type SaveSource = "app" | "extension" | "import" | "agent" | "unknown";

export type NewItemSummary = { id: string; type: Item["type"]; createdAt: number };
export type SourcedItem = NewItemSummary & { source: SaveSource };

/** A stretch of time when saves came from one source, such as an import. `end` is null while it runs. */
export type SaveSourceWindow = { source: SaveSource; start: number; end: number | null };

export type SaveSourceHints = {
  /** Items an agent created, read from the agent change log. */
  agentItemIds: ReadonlySet<string>;
  /** Items whose source the saving code recorded by id. */
  marks: ReadonlyMap<string, SaveSource>;
  windows: readonly SaveSourceWindow[];
};

/** Clock slack around a window, for items stamped just before the window opened its record. */
const WINDOW_SLACK_MS = 1000;

/** Agent log first, then an id mark, then the newest window that covers the item's time. */
export function resolveSaveSource(item: { id: string; createdAt: number }, hints: SaveSourceHints, now: number): SaveSource {
  if (hints.agentItemIds.has(item.id)) return "agent";
  const marked = hints.marks.get(item.id);
  if (marked) return marked;
  let best: SaveSourceWindow | null = null;
  for (const window of hints.windows) {
    const covers = item.createdAt >= window.start - WINDOW_SLACK_MS && item.createdAt <= (window.end ?? now) + WINDOW_SLACK_MS;
    if (covers && (!best || window.start > best.start)) best = window;
  }
  return best?.source ?? "unknown";
}

/** More new items than this from one source at once is a bulk save, sent as one items_imported event. */
export const IMPORT_BATCH_SIZE = 10;

/**
 * Turns items created since the last check into events. `libraryCount` is the number of items outside Trash
 * after those saves; `newItems` is sorted oldest first. Imports, and any source with more than
 * IMPORT_BATCH_SIZE new items, become one items_imported event; other saves are one item_saved each.
 */
export function saveEventsFor(newItems: readonly SourcedItem[], libraryCount: number): AnalyticsEvent[] {
  if (newItems.length === 0) return [];
  const before = Math.max(0, libraryCount - newItems.length);
  const bySource = new Map<SaveSource, { item: SourcedItem; position: number }[]>();
  newItems.forEach((item, position) => {
    const group = bySource.get(item.source) ?? [];
    group.push({ item, position });
    bySource.set(item.source, group);
  });
  const events: AnalyticsEvent[] = [];
  for (const [source, group] of bySource) {
    if (source === "import" || group.length > IMPORT_BATCH_SIZE) {
      const last = group[group.length - 1];
      events.push({
        name: "items_imported",
        properties: { source, count: group.length, library_size: before + last.position + 1, is_first: before === 0 && group[0].position === 0 },
        timestamp: last.item.createdAt,
      });
      continue;
    }
    for (const { item, position } of group) {
      events.push({
        name: "item_saved",
        properties: { item_type: item.type, source, is_first: before + position === 0, library_size: before + position + 1 },
        timestamp: item.createdAt,
      });
    }
  }
  return events.sort((a, b) => a.timestamp - b.timestamp);
}

/** Save-dialog failure kinds, by error class name and validation code. Messages are never sent. */
export function saveFailureReason(error: unknown, savedButOrganiseFailed: boolean): string {
  if (savedButOrganiseFailed) return "organise_failed";
  if (!(error instanceof Error)) return "unknown";
  const code = (error as Error & { code?: unknown }).code;
  const kind = error.name.replace(/ValidationError$/, "").toLowerCase();
  if (error.name.endsWith("ValidationError")) return typeof code === "string" ? `${kind}_${code.replace(/-/g, "_")}` : `${kind}_invalid`;
  if (error.name === "QuotaExceededError") return "storage_full";
  return "unknown";
}

const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Campaign tags are the only query parameters kept: Keepall's own parameters can hold search terms. */
const KEPT_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "ref"];

/** A path with item ids replaced by ":id", so /items/<uuid> pages group together and ids stay private. */
export function analyticsPath(pathname: string): string {
  return pathname.split("/").map((segment) => (UUID_SEGMENT.test(segment) ? ":id" : segment)).join("/");
}

/**
 * A URL with item ids replaced, the hash dropped and only campaign parameters kept. Values that are not
 * URLs, such as PostHog's "$direct" referrer, come back unchanged.
 */
export function analyticsUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return value;
  }
  const kept = new URLSearchParams();
  for (const name of KEPT_PARAMS) {
    const param = url.searchParams.get(name);
    if (param !== null) kept.set(name, param);
  }
  const query = kept.toString();
  return `${url.origin}${analyticsPath(url.pathname)}${query ? `?${query}` : ""}`;
}

const URL_PROPERTIES = new Set(["$current_url", "$referrer", "$initial_current_url", "$initial_referrer"]);
const PATH_PROPERTIES = new Set(["$pathname", "$initial_pathname", "$prev_pageview_pathname"]);

/** Cleans the URL and path properties PostHog adds to an event, its $set and its $set_once. */
export function cleanAnalyticsProperties<T extends Record<string, unknown> | undefined>(properties: T): T {
  if (!properties) return properties;
  const cleaned: Record<string, unknown> = { ...properties };
  for (const [key, value] of Object.entries(cleaned)) {
    if (typeof value !== "string") continue;
    if (URL_PROPERTIES.has(key)) cleaned[key] = analyticsUrl(value);
    else if (PATH_PROPERTIES.has(key)) cleaned[key] = analyticsPath(value);
  }
  return cleaned as T;
}

/**
 * The same-origin path PostHog's requests go through (rewritten to PostHog's EU hosts in next.config.ts), so
 * blockers that block PostHog's own domains don't drop them. The service worker leaves it to the network.
 */
export const ANALYTICS_PROXY_PATH = "/klp";

/** The owner-only `?analytics=off` / `?analytics=on` switch that leaves a browser out of analytics. */
export type AnalyticsSwitch = "off" | "on";

const SWITCH_PARAM = "analytics";

/** Reads `analytics=off` or `analytics=on` from a query string; any other value, or none, is null. */
export function analyticsSwitchFromSearch(search: string): AnalyticsSwitch | null {
  const value = new URLSearchParams(search).get(SWITCH_PARAM)?.toLowerCase();
  return value === "off" || value === "on" ? value : null;
}

/** The query string without the `analytics` parameter, other parameters left exactly as written. */
export function searchWithoutAnalyticsSwitch(search: string): string {
  const kept = search.replace(/^\?/, "").split("&").filter((part) => {
    if (!part) return false;
    const name = part.split("=")[0].replace(/\+/g, " ");
    try {
      return decodeURIComponent(name) !== SWITCH_PARAM;
    } catch {
      return name !== SWITCH_PARAM;
    }
  });
  return kept.length ? `?${kept.join("&")}` : "";
}
