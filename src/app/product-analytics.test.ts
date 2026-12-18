import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const posthog = vi.hoisted(() => {
  let optedOut = false;
  return {
    init: vi.fn(),
    register: vi.fn(),
    capture: vi.fn(),
    has_opted_out_capturing: vi.fn(() => optedOut),
    opt_out_capturing: vi.fn(() => { optedOut = true; }),
    opt_in_capturing: vi.fn(() => { optedOut = false; }),
    setOptedOut(value: boolean) { optedOut = value; },
  };
});

vi.mock("posthog-js", () => ({ default: posthog }));
vi.mock("@/persistence/analytics-items", () => ({
  countActiveItems: vi.fn(async () => 0),
  listAgentCreatedItemIds: vi.fn(async () => []),
  listItemsCreatedAfter: vi.fn(async () => []),
  readLibrarySummary: vi.fn(),
}));

const OFF_KEY = "keepall:analytics-off";
const CURSOR_KEY = "keepall:analytics-save-cursor";

async function loadAnalytics(key = "phc_test") {
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", key);
  vi.resetModules();
  return import("./product-analytics");
}

describe("usage stats switch", () => {
  beforeEach(() => {
    window.localStorage.clear();
    posthog.setOptedOut(false);
    vi.clearAllMocks();
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "doNotTrack");
    Reflect.deleteProperty(navigator, "globalPrivacyControl");
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("is on until switched off, and shares the stored flag with ?analytics=off", async () => {
    const analytics = await loadAnalytics();
    expect(analytics.analyticsSharingOn()).toBe(true);
    analytics.setAnalyticsSharing(false);
    expect(window.localStorage.getItem(OFF_KEY)).toBe("1");
    expect(analytics.analyticsSharingOn()).toBe(false);
    expect(analytics.productAnalyticsEnabled()).toBe(false);
  });

  it("turning off opts a loaded PostHog out and drops queued events", async () => {
    const analytics = await loadAnalytics();
    await analytics.startProductAnalytics();
    expect(posthog.init).toHaveBeenCalledWith("phc_test", expect.objectContaining({ api_host: "/klp", ui_host: "https://eu.posthog.com" }));
    analytics.setAnalyticsSharing(false);
    expect(posthog.opt_out_capturing).toHaveBeenCalledTimes(1);
    analytics.trackEvent("capture_opened", { trigger: "button" });
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("turning on opts PostHog back in without an opt-in event and counts saves only from then", async () => {
    vi.useFakeTimers({ now: 5_000, toFake: ["Date"] });
    const analytics = await loadAnalytics();
    await analytics.startProductAnalytics();
    analytics.setAnalyticsSharing(false);
    window.localStorage.setItem(CURSOR_KEY, "1000");

    analytics.setAnalyticsSharing(true);
    expect(window.localStorage.getItem(OFF_KEY)).toBeNull();
    expect(window.localStorage.getItem(CURSOR_KEY)).toBe("5000");
    await analytics.startProductAnalytics();
    expect(posthog.opt_in_capturing).toHaveBeenCalledWith({ captureEventName: false });
    analytics.trackEvent("capture_opened", { trigger: "button" });
    expect(posthog.capture).toHaveBeenCalledWith("capture_opened", { trigger: "button" }, undefined);
  });

  it("turning on when already on leaves the save cursor alone", async () => {
    const analytics = await loadAnalytics();
    window.localStorage.setItem(CURSOR_KEY, "1000");
    analytics.setAnalyticsSharing(true);
    expect(window.localStorage.getItem(CURSOR_KEY)).toBe("1000");
  });

  it("opts back in a PostHog that remembered an opt-out from an earlier switch-off", async () => {
    posthog.setOptedOut(true);
    const analytics = await loadAnalytics();
    await analytics.startProductAnalytics();
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
  });

  it("never opts in while Do Not Track is on", async () => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    posthog.setOptedOut(true);
    const analytics = await loadAnalytics();
    expect(analytics.doNotTrackOn()).toBe(true);
    await analytics.startProductAnalytics();
    expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  });

  it("treats Global Privacy Control like Do Not Track", async () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    posthog.setOptedOut(true);
    const analytics = await loadAnalytics();
    expect(analytics.doNotTrackOn()).toBe(true);
    await analytics.startProductAnalytics();
    expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  });

  it("tells subscribers when the switch changes", async () => {
    const analytics = await loadAnalytics();
    const listener = vi.fn();
    const stop = analytics.subscribeToAnalyticsSharing(listener);
    analytics.setAnalyticsSharing(false);
    analytics.setAnalyticsSharing(true);
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    analytics.setAnalyticsSharing(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("is not configured without a project key", async () => {
    const analytics = await loadAnalytics("");
    expect(analytics.productAnalyticsConfigured()).toBe(false);
    expect(analytics.productAnalyticsEnabled()).toBe(false);
  });
});
