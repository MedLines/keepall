import { afterEach, describe, expect, it } from "vitest";
import { inlineArrowStep, isRightToLeft } from "./reading-direction";

afterEach(() => { document.documentElement.dir = "ltr"; });

describe("inlineArrowStep", () => {
  it("moves forward with Right in a left-to-right layout", () => {
    expect(isRightToLeft()).toBe(false);
    expect(inlineArrowStep("ArrowRight")).toBe(1);
    expect(inlineArrowStep("ArrowLeft")).toBe(-1);
    expect(inlineArrowStep("ArrowUp")).toBe(0);
  });

  it("moves forward with Left in a right-to-left layout", () => {
    document.documentElement.dir = "rtl";
    expect(isRightToLeft()).toBe(true);
    expect(inlineArrowStep("ArrowLeft")).toBe(1);
    expect(inlineArrowStep("ArrowRight")).toBe(-1);
  });

  it("follows the closest dir", () => {
    document.documentElement.dir = "rtl";
    const controls = document.createElement("div");
    controls.dir = "ltr";
    document.body.append(controls);
    expect(inlineArrowStep("ArrowRight", controls)).toBe(1);
    controls.remove();
  });
});
