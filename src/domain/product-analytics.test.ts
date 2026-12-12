import { describe, expect, it } from "vitest";
import { analyticsPath, analyticsUrl, cleanAnalyticsProperties, IMPORT_BATCH_SIZE, saveEventsFor } from "./product-analytics";

const ID = "3f2b8c1e-9a4d-4e7f-8b2a-1c5d6e7f8a9b";

describe("saveEventsFor", () => {
  it("marks the first save in an empty library", () => {
    expect(saveEventsFor([{ type: "link", createdAt: 100 }], 1)).toEqual([
      { name: "item_saved", properties: { item_type: "link", is_first: true, library_size: 1 }, timestamp: 100 },
    ]);
  });

  it("counts several saves in order from the size before them", () => {
    const events = saveEventsFor([{ type: "note", createdAt: 1 }, { type: "image", createdAt: 2 }], 5);
    expect(events.map((event) => event.properties)).toEqual([
      { item_type: "note", is_first: false, library_size: 4 },
      { item_type: "image", is_first: false, library_size: 5 },
    ]);
  });

  it("sends one items_imported event for a bulk import", () => {
    const items = Array.from({ length: IMPORT_BATCH_SIZE + 1 }, (_, index) => ({ type: "link" as const, createdAt: index }));
    expect(saveEventsFor(items, IMPORT_BATCH_SIZE + 1)).toEqual([
      { name: "items_imported", properties: { count: IMPORT_BATCH_SIZE + 1, library_size: IMPORT_BATCH_SIZE + 1, is_first: true }, timestamp: IMPORT_BATCH_SIZE },
    ]);
  });

  it("sends nothing when there are no new items", () => {
    expect(saveEventsFor([], 3)).toEqual([]);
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
