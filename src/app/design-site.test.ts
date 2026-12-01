import { describe, expect, test } from "vitest";
import { designSlugFromPath } from "./design-site";

describe("designSlugFromPath", () => {
  test("reads the slug under /design on the product's hosts", () => {
    expect(designSlugFromPath("/design")).toBe("");
    expect(designSlugFromPath("/design/")).toBe("");
    expect(designSlugFromPath("/design/colors")).toBe("colors");
  });

  test("reads the slug at the root on the design host", () => {
    expect(designSlugFromPath("/")).toBe("");
    expect(designSlugFromPath("/text-field")).toBe("text-field");
  });
});
