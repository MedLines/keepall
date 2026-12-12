import type { Item } from "./item";

/**
 * Product analytics rules. Events carry an item's type and counts, never its title, link, notes, files or
 * search terms. The event list and funnel live in docs/product-analytics.md.
 */
export type AnalyticsEventName = "first_save_prompt_viewed" | "capture_opened" | "item_saved" | "items_imported";

export type AnalyticsProperties = Record<string, string | number | boolean>;

export type AnalyticsEvent = {
  name: AnalyticsEventName;
  properties: AnalyticsProperties;
  /** When the item was saved, so a save the app notices later still lands at the right time. */
  timestamp: number;
};

export type NewItemSummary = { type: Item["type"]; createdAt: number };

/** More new items than this at once is a bulk import, sent as one items_imported event. */
export const IMPORT_BATCH_SIZE = 10;

/**
 * Turns items created since the last check into events. `libraryCount` is the number of items outside Trash
 * after those saves; `newItems` is sorted oldest first.
 */
export function saveEventsFor(newItems: readonly NewItemSummary[], libraryCount: number): AnalyticsEvent[] {
  if (newItems.length === 0) return [];
  const before = Math.max(0, libraryCount - newItems.length);
  if (newItems.length > IMPORT_BATCH_SIZE) {
    return [{
      name: "items_imported",
      properties: { count: newItems.length, library_size: libraryCount, is_first: before === 0 },
      timestamp: newItems[newItems.length - 1].createdAt,
    }];
  }
  return newItems.map((item, index) => ({
    name: "item_saved",
    properties: { item_type: item.type, is_first: before + index === 0, library_size: before + index + 1 },
    timestamp: item.createdAt,
  }));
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
