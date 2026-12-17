import { describe, expect, it } from "vitest";
import {
  analyticsPath, analyticsSwitchFromSearch, analyticsUrl, searchWithoutAnalyticsSwitch, cleanAnalyticsProperties, IMPORT_BATCH_SIZE, resolveSaveSource, saveEventsFor, saveFailureReason,
  type SaveSource, type SaveSourceHints,
} from "./product-analytics";

const ID = "3f2b8c1e-9a4d-4e7f-8b2a-1c5d6e7f8a9b";

type Source = SaveSource;
const item = (id: string, type: "link" | "note" | "image", createdAt: number, source: Source = "app") => ({ id, type, createdAt, source });

describe("saveEventsFor", () => {
  it("marks the first save in an empty library", () => {
    expect(saveEventsFor([item("a", "link", 100)], 1)).toEqual([
      { name: "item_saved", properties: { item_type: "link", source: "app", is_first: true, library_size: 1 }, timestamp: 100 },
    ]);
  });

  it("counts several saves in order from the size before them", () => {
    const events = saveEventsFor([item("a", "note", 1), item("b", "image", 2, "extension")], 5);
    expect(events.map((event) => event.properties)).toEqual([
      { item_type: "note", source: "app", is_first: false, library_size: 4 },
      { item_type: "image", source: "extension", is_first: false, library_size: 5 },
    ]);
  });

  it("sends one items_imported event for many saves from one source", () => {
    const items = Array.from({ length: IMPORT_BATCH_SIZE + 1 }, (_, index) => item(`i${index}`, "link", index, "agent"));
    expect(saveEventsFor(items, IMPORT_BATCH_SIZE + 1)).toEqual([
      { name: "items_imported", properties: { source: "agent", count: IMPORT_BATCH_SIZE + 1, library_size: IMPORT_BATCH_SIZE + 1, is_first: true }, timestamp: IMPORT_BATCH_SIZE },
    ]);
  });

  it("groups imports into one event however few, and keeps other saves separate", () => {
    const events = saveEventsFor([item("a", "link", 1, "import"), item("b", "note", 2), item("c", "link", 3, "import")], 3);
    expect(events).toEqual([
      { name: "item_saved", properties: { item_type: "note", source: "app", is_first: false, library_size: 2 }, timestamp: 2 },
      { name: "items_imported", properties: { source: "import", count: 2, library_size: 3, is_first: true }, timestamp: 3 },
    ]);
  });

  it("sends nothing when there are no new items", () => {
    expect(saveEventsFor([], 3)).toEqual([]);
  });
});

describe("resolveSaveSource", () => {
  const hints = (overrides: Partial<SaveSourceHints> = {}): SaveSourceHints => ({ agentItemIds: new Set(), marks: new Map(), windows: [], ...overrides });

  it("prefers the agent log, then an id mark, then a window", () => {
    const all = hints({
      agentItemIds: new Set(["a"]),
      marks: new Map([["a", "app"], ["b", "extension"]]),
      windows: [{ source: "import", start: 0, end: 100 }],
    });
    expect(resolveSaveSource({ id: "a", createdAt: 50 }, all, 200)).toBe("agent");
    expect(resolveSaveSource({ id: "b", createdAt: 50 }, all, 200)).toBe("extension");
    expect(resolveSaveSource({ id: "c", createdAt: 50 }, all, 200)).toBe("import");
  });

  it("treats an open window as running until now, and anything else as unknown", () => {
    const open = hints({ windows: [{ source: "import", start: 10_000, end: null }] });
    expect(resolveSaveSource({ id: "x", createdAt: 15_000 }, open, 20_000)).toBe("import");
    expect(resolveSaveSource({ id: "x", createdAt: 1_000 }, open, 20_000)).toBe("unknown");
  });

  it("uses the newest window when windows overlap", () => {
    const overlapping = hints({ windows: [{ source: "import", start: 0, end: 10_000 }, { source: "app", start: 5_000, end: 6_000 }] });
    expect(resolveSaveSource({ id: "x", createdAt: 5_500 }, overlapping, 20_000)).toBe("app");
  });
});

describe("saveFailureReason", () => {
  class ImageValidationError extends Error {
    constructor(readonly code: string) { super("Images must be PNG"); this.name = "ImageValidationError"; }
  }
  class LinkValidationError extends Error {
    constructor() { super("https://private.example/tax is not a valid link"); this.name = "LinkValidationError"; }
  }

  it("names the error kind and code, never the message", () => {
    expect(saveFailureReason(new ImageValidationError("too-large"), false)).toBe("image_too_large");
    expect(saveFailureReason(new LinkValidationError(), false)).toBe("link_invalid");
    expect(saveFailureReason(new Error("boom"), false)).toBe("unknown");
    expect(saveFailureReason(new Error("boom"), true)).toBe("organise_failed");
  });
});

describe("analytics URLs", () => {
  it("replaces item ids in paths", () => {
    expect(analyticsPath(`/items/${ID}`)).toBe("/items/:id");
    expect(analyticsPath("/fr/help")).toBe("/fr/help");
  });

  it("drops search terms and hashes but keeps campaign tags", () => {
    expect(analyticsUrl(`https://keepall.app/items/${ID}?q=tax+return&utm_source=x#keepall-bulk-import=${ID}`))
      .toBe("https://keepall.app/items/:id?utm_source=x");
    expect(analyticsUrl("https://keepall.app/?q=secret")).toBe("https://keepall.app/");
  });

  it("leaves values that are not URLs alone", () => {
    expect(analyticsUrl("$direct")).toBe("$direct");
  });

  it("cleans PostHog's URL and path properties only", () => {
    expect(cleanAnalyticsProperties({
      $current_url: "https://keepall.app/?q=secret",
      $pathname: `/items/${ID}`,
      $initial_referrer: "$direct",
      item_type: "link",
      library_size: 3,
    })).toEqual({
      $current_url: "https://keepall.app/",
      $pathname: "/items/:id",
      $initial_referrer: "$direct",
      item_type: "link",
      library_size: 3,
    });
    expect(cleanAnalyticsProperties(undefined)).toBeUndefined();
  });
});

describe("analyticsSwitchFromSearch", () => {
  it("reads off and on, in any case", () => {
    expect(analyticsSwitchFromSearch("?analytics=off")).toBe("off");
    expect(analyticsSwitchFromSearch("?q=cats&analytics=ON")).toBe("on");
    expect(analyticsSwitchFromSearch("analytics=Off")).toBe("off");
  });

  it("ignores other values and a missing parameter", () => {
    expect(analyticsSwitchFromSearch("")).toBeNull();
    expect(analyticsSwitchFromSearch("?analytics=")).toBeNull();
    expect(analyticsSwitchFromSearch("?analytics=false")).toBeNull();
    expect(analyticsSwitchFromSearch("?analytics=offf")).toBeNull();
    expect(analyticsSwitchFromSearch("?other=off")).toBeNull();
  });
});

describe("searchWithoutAnalyticsSwitch", () => {
  it("removes only the analytics parameter and keeps the rest as written", () => {
    expect(searchWithoutAnalyticsSwitch("?analytics=off")).toBe("");
    expect(searchWithoutAnalyticsSwitch("?q=a%20b+c&analytics=off&utm_source=x")).toBe("?q=a%20b+c&utm_source=x");
    expect(searchWithoutAnalyticsSwitch("?analytics=on&analytics=off&ref=y")).toBe("?ref=y");
    expect(searchWithoutAnalyticsSwitch("?%61nalytics=off&ref=y")).toBe("?ref=y");
  });

  it("leaves a query without the parameter unchanged", () => {
    expect(searchWithoutAnalyticsSwitch("")).toBe("");
    expect(searchWithoutAnalyticsSwitch("?q=cats&analyticsx=1")).toBe("?q=cats&analyticsx=1");
  });
});
