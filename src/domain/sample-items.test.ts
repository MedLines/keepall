import { describe, expect, test } from "vitest";
import { analyticsPath } from "./product-analytics";
import { buildSampleItemSpecs, isSampleFileSpec, isSampleItemId, SAMPLE_ITEM_IDS, type SampleItemText } from "./sample-items";

const text = new Proxy({}, { get: (_, key) => String(key) }) as SampleItemText;

describe("sample items", () => {
  test("every sample has its own fixed id", () => {
    const specs = buildSampleItemSpecs(text);
    expect(new Set(specs.map((spec) => spec.id)).size).toBe(specs.length);
    expect(specs.every((spec) => isSampleItemId(spec.id))).toBe(true);
    expect(isSampleItemId("5a3b1e00-6b0c-4c7a-9d10-000000000099")).toBe(false);
  });

  test("the welcome note comes last so it tops the newest-first library", () => {
    expect(buildSampleItemSpecs(text).at(-1)).toMatchObject({ key: "welcome", type: "note" });
  });

  test("shows every kind of item, in and out of the sample collection", () => {
    const specs = buildSampleItemSpecs(text);
    expect(specs.map((spec) => spec.type).sort()).toEqual(["document", "image", "image", "image", "link", "link", "link", "note", "note", "video"]);
    expect(specs.some((spec) => spec.inCollection)).toBe(true);
    expect(specs.some((spec) => !spec.inCollection)).toBe(true);
    for (const spec of specs) if (spec.type === "link") expect(spec.url).toMatch(/^https:\/\//);
    for (const spec of specs) if (isSampleFileSpec(spec)) expect(spec.path).toMatch(/^\/marketing\//);
  });

  test("sample ids stay private in analytics paths", () => {
    expect(analyticsPath(`/items/${SAMPLE_ITEM_IDS.welcome}`)).toBe("/items/:id");
  });
});
