import type { PostHog } from "posthog-js";
import {
  ANALYTICS_PROXY_PATH,
  analyticsSwitchFromSearch,
  cleanAnalyticsProperties,
  searchWithoutAnalyticsSwitch,
  resolveSaveSource,
  saveEventsFor,
  type AnalyticsEventName,
  type AnalyticsProperties,
} from "@/domain/product-analytics";
import { countActiveItems, listAgentCreatedItemIds, listItemsCreatedAfter, readLibrarySummary } from "@/persistence/analytics-items";
import { getThemeSnapshot, THEME_STORAGE_KEY } from "./theme-preference";
import { readSaveSourceHints } from "./save-source-hints";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const SAVE_CURSOR_KEY = "keepall:analytics-save-cursor";
const SUMMARY_DAY_KEY = "keepall:analytics-summary-day";
/** Set by `?analytics=off` or the Settings switch, cleared by `?analytics=on` or the switch: leaves this browser out. */
const ANALYTICS_OFF_KEY = "keepall:analytics-off";

type QueuedEvent = { name: AnalyticsEventName; properties: AnalyticsProperties; timestamp?: number };

let client: PostHog | null = null;
let starting: Promise<void> | null = null;
const queue: QueuedEvent[] = [];
let switchApplied = false;
const sharingListeners = new Set<() => void>();

function notifySharingListeners(): void {
  for (const listener of sharingListeners) listener();
}

/** Stores the off switch, or clears it so that saves made while it was off stay unreported. */
function storeAnalyticsOff(off: boolean): void {
  try {
    if (off) window.localStorage.setItem(ANALYTICS_OFF_KEY, "1");
    else if (window.localStorage.getItem(ANALYTICS_OFF_KEY)) {
      window.localStorage.removeItem(ANALYTICS_OFF_KEY);
      // Count saves only from now on.
      window.localStorage.setItem(SAVE_CURSOR_KEY, String(Date.now()));
    }
  } catch {
    // Storage is unavailable; the switch can't be remembered.
  }
}

/**
 * Stores or clears the off switch from the page's `analytics` parameter, then removes that parameter from the
 * address. Runs once, on the first check in the browser, so it lands before any event or page view whichever
 * component tracks first.
 */
function applyAnalyticsSwitch(): void {
  if (switchApplied || typeof window === "undefined") return;
  switchApplied = true;
  const choice = analyticsSwitchFromSearch(window.location.search);
  if (!choice) return;
  storeAnalyticsOff(choice === "off");
  notifySharingListeners();
  const { pathname, search, hash } = window.location;
  window.history.replaceState(window.history.state, "", `${pathname}${searchWithoutAnalyticsSwitch(search)}${hash}`);
}

function analyticsOffHere(): boolean {
  try {
    return window.localStorage.getItem(ANALYTICS_OFF_KEY) === "1";
  } catch {
    return false;
  }
}

/** True when a project key is set at build time and this browser has not been switched off. */
function analyticsAllowed(): boolean {
  if (!POSTHOG_KEY) return false;
  applyAnalyticsSwitch();
  if (typeof window !== "undefined" && analyticsOffHere()) {
    queue.length = 0;
    // A tab that loaded PostHog before the switch would otherwise keep sending its own page views.
    if (client && !client.has_opted_out_capturing()) client.opt_out_capturing();
    return false;
  }
  return true;
}

/**
 * PostHog runs only when a project key is set at build time and this browser has not been switched off with
 * `?analytics=off` or in Settings; otherwise every call here does nothing.
 */
export function productAnalyticsEnabled(): boolean {
  return analyticsAllowed();
}

/** Whether this build has a PostHog project key; without one there is nothing to switch on or off. */
export function productAnalyticsConfigured(): boolean {
  return Boolean(POSTHOG_KEY);
}

/** Do Not Track or Global Privacy Control, the two signals PostHog's `respect_dnt` honours. */
export function doNotTrackOn(): boolean {
  if (typeof window === "undefined") return false;
  const values = [
    navigator.doNotTrack,
    (navigator as Navigator & { msDoNotTrack?: string }).msDoNotTrack,
    (window as Window & { doNotTrack?: string }).doNotTrack,
    (navigator as Navigator & { globalPrivacyControl?: boolean | string }).globalPrivacyControl,
  ];
  return values.some((value) => value === true || value === "true" || value === "1" || value === "yes");
}

/** Whether this browser shares anonymous usage stats: false once switched off in Settings or with `?analytics=off`. */
export function analyticsSharingOn(): boolean {
  if (typeof window === "undefined") return true;
  return !analyticsOffHere();
}

/**
 * Turns usage stats on or off for this browser, the same switch as `?analytics=off|on`, taking effect in this
 * tab at once: off drops queued events and opts a loaded PostHog out; on lets ProductAnalyticsRunner start
 * PostHog again or opt it back in. Saves made while off are never reported.
 */
export function setAnalyticsSharing(on: boolean): void {
  storeAnalyticsOff(!on);
  if (!on) analyticsAllowed();
  notifySharingListeners();
}

/** Calls `listener` when sharing is switched on or off, in this tab or another. */
export function subscribeToAnalyticsSharing(listener: () => void): () => void {
  function onStorage(event: StorageEvent) {
    if (event.key === ANALYTICS_OFF_KEY || event.key === null) listener();
  }
  sharingListeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    sharingListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** A PostHog that opted out while switched off captures again, unless the browser asks not to be tracked. */
function optBackIn(posthog: PostHog): void {
  if (posthog.has_opted_out_capturing() && !doNotTrackOn()) posthog.opt_in_capturing({ captureEventName: false });
}

/**
 * Loads PostHog after mount, once, and opts it back in after the switch was turned on again. Events tracked
 * before it loads wait in a queue.
 */
export function startProductAnalytics(): Promise<void> {
  if (!POSTHOG_KEY || !analyticsAllowed()) return Promise.resolve();
  if (client) optBackIn(client);
  starting ??= import("posthog-js").then(({ default: posthog }) => {
    // Switched off while PostHog was downloading: don't start it; switching on again starts over.
    if (!analyticsAllowed()) {
      starting = null;
      return;
    }
    posthog.init(POSTHOG_KEY, {
      // Same-origin path rewritten to PostHog EU (next.config.ts), so domain blockers don't drop events.
      api_host: ANALYTICS_PROXY_PATH,
      ui_host: "https://eu.posthog.com",
      defaults: "2026-08-30",
      // No person profiles: events stay anonymous, which is all funnels and retention need.
      person_profiles: "identified_only",
      persistence: "localStorage",
      respect_dnt: true,
      // Only the named events below and page views. Nothing that reads the page or records the screen.
      autocapture: false,
      capture_pageview: "history_change",
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      disable_web_experiments: true,
      disable_external_dependency_loading: true,
      advanced_disable_feature_flags: true,
      mask_personal_data_properties: true,
      before_send: (event) => event && {
        ...event,
        properties: cleanAnalyticsProperties(event.properties),
        $set: cleanAnalyticsProperties(event.$set),
        $set_once: cleanAnalyticsProperties(event.$set_once),
      },
    });
    // PostHog remembers an opt-out from an earlier switch-off; the switch is on now.
    optBackIn(posthog);
    posthog.register({ keepall_env: process.env.NODE_ENV, ...contextProperties() });
    client = posthog;
    for (const event of queue.splice(0)) send(event);
  });
  return starting;
}

function savedThemeChoice(): string {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) ? "chosen" : "system";
  } catch {
    return "system";
  }
}

/** Sent with every event: interface language, theme, and whether Keepall runs as an installed app. */
function contextProperties(): AnalyticsProperties {
  return {
    ui_language: document.documentElement.lang || "en",
    theme: getThemeSnapshot(),
    theme_choice: savedThemeChoice(),
    display_mode: window.matchMedia?.("(display-mode: standalone)").matches ? "installed_app" : "browser",
  };
}

/** Refreshes the context properties after the language or theme changes. */
export function refreshContextProperties(): void {
  client?.register(contextProperties());
}

function send({ name, properties, timestamp }: QueuedEvent) {
  client?.capture(name, properties, timestamp === undefined ? undefined : { timestamp: new Date(timestamp) });
}

export function trackEvent(name: AnalyticsEventName, properties: AnalyticsProperties = {}, timestamp?: number): void {
  if (!analyticsAllowed()) return;
  if (client) send({ name, properties, timestamp });
  else queue.push({ name, properties, timestamp });
}

function withSaveLock(task: () => Promise<void>): Promise<void> {
  // Two open Keepall tabs both notice a save; the lock lets only one of them report it.
  if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request("keepall-analytics-saves", task).then(() => undefined);
  return task();
}

/**
 * Reports items saved since the last check, from this tab, the extension or another tab. The first check
 * only sets the starting point, so a library that existed before analytics is not reported as new saves.
 */
export function recordNewSaves(now = Date.now()): Promise<void> {
  if (!analyticsAllowed()) return Promise.resolve();
  return withSaveLock(async () => {
    let cursor: number;
    try {
      cursor = Number(window.localStorage.getItem(SAVE_CURSOR_KEY));
      if (!cursor) {
        window.localStorage.setItem(SAVE_CURSOR_KEY, String(now));
        return;
      }
    } catch {
      return;
    }
    const fresh = await listItemsCreatedAfter(cursor);
    if (fresh.length === 0) return;
    const [libraryCount, agentItemIds] = await Promise.all([countActiveItems(), listAgentCreatedItemIds(cursor - 60_000)]);
    const hints = { agentItemIds, ...readSaveSourceHints(now) };
    const sourced = fresh.map((item) => ({ ...item, source: resolveSaveSource(item, hints, now) }));
    for (const event of saveEventsFor(sourced, libraryCount)) trackEvent(event.name, event.properties, event.timestamp);
    try {
      window.localStorage.setItem(SAVE_CURSOR_KEY, String(fresh[fresh.length - 1].createdAt));
    } catch {
      // Storage became unavailable; the next check reports these saves again, which is better than losing them.
    }
  }).catch(() => undefined);
}

/** Sends library_summary at most once a day per browser: counts that show whether people organise and back up. */
export async function sendDailyLibrarySummary(now = new Date()): Promise<void> {
  if (!analyticsAllowed()) return;
  const day = now.toISOString().slice(0, 10);
  try {
    if (window.localStorage.getItem(SUMMARY_DAY_KEY) === day) return;
    window.localStorage.setItem(SUMMARY_DAY_KEY, day);
  } catch {
    return;
  }
  try {
    const summary = await readLibrarySummary();
    trackEvent("library_summary", {
      library_size: summary.items,
      organised_items: summary.organisedItems,
      organised_share: summary.items ? Math.round((summary.organisedItems / summary.items) * 100) : 0,
      collections: summary.collections,
      tags: summary.tags,
      backup_folder_on: summary.backupFolderOn,
      agents_connected: summary.agentsConnected,
    });
  } catch {
    // A database that can't be read today is tried again tomorrow.
  }
}
