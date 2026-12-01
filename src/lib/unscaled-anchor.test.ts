import { afterEach, describe, expect, it } from "vitest";
import { unscaledAnchor, unscaledRect } from "./unscaled-anchor";

// jsdom has no layout: each element reports a fixed visual box, and its styles say how it is scaled.
function box(visual: DOMRect, style: Partial<CSSStyleDeclaration>) {
  const element = document.createElement("button");
  Object.assign(element.style, style);
  element.getBoundingClientRect = () => visual;
  document.body.append(element);
  return element;
}

const rest = new DOMRect(100, 50, 40, 36);
// A 40×36 control pressed to 0.96 around its centre (transform-origin 20px 18px).
const pressed = new DOMRect(100.8, 50.72, 38.4, 34.56);

afterEach(() => document.body.replaceChildren());

describe("unscaledRect", () => {
  it("returns the box at rest unchanged", () => {
    expect(unscaledRect(box(rest, {}))).toEqual(rest);
  });

  it("removes a press shrink in transform", () => {
    const rect = unscaledRect(box(pressed, { transform: "matrix(0.96, 0, 0, 0.96, 0, 0)", transformOrigin: "20px 18px" }));
    for (const key of ["x", "y", "width", "height"] as const) expect(rect[key]).toBeCloseTo(rest[key], 6);
  });

  it("removes a press shrink in the scale property", () => {
    const rect = unscaledRect(box(pressed, { scale: "0.96", transformOrigin: "20px 18px" }));
    for (const key of ["x", "y", "width", "height"] as const) expect(rect[key]).toBeCloseTo(rest[key], 6);
  });

  it("keeps the origin in place when the shrink is not centred", () => {
    // Origin at the top-left corner: the shrunk box keeps its top-left.
    const rect = unscaledRect(box(new DOMRect(100, 50, 38.4, 34.56), { transform: "matrix(0.96, 0, 0, 0.96, 0, 0)", transformOrigin: "0px 0px" }));
    for (const key of ["x", "y", "width", "height"] as const) expect(rect[key]).toBeCloseTo(rest[key], 6);
  });

  it("keeps a mirrored element's box", () => {
    expect(unscaledRect(box(rest, { scale: "-1 1", transformOrigin: "20px 18px" }))).toEqual(rest);
  });

  it("keeps a mirror about a corner origin and removes only the press", () => {
    // 40px wide at x 100, mirrored about its left edge: the box lies at 60..100.
    const mirrored = new DOMRect(60, 50, 40, 36);
    expect(unscaledRect(box(mirrored, { scale: "-1 1", transformOrigin: "0px 0px" }))).toEqual(mirrored);
    // The same mirror pressed to 0.96: x 100 - 38.4, y unchanged at the origin's top edge.
    const rect = unscaledRect(box(new DOMRect(61.6, 50, 38.4, 34.56), { scale: "-1 1", transform: "matrix(0.96, 0, 0, 0.96, 0, 0)", transformOrigin: "0px 0px" }));
    for (const key of ["x", "y", "width", "height"] as const) expect(rect[key]).toBeCloseTo(mirrored[key], 6);
  });

  it("leaves rotated and skewed elements to their plain box", () => {
    expect(unscaledRect(box(pressed, { transform: "matrix(0.9, 0.1, -0.1, 0.9, 0, 0)" }))).toBe(pressed);
    expect(unscaledRect(box(pressed, { rotate: "10deg", transform: "matrix(0.96, 0, 0, 0.96, 0, 0)" }))).toBe(pressed);
  });
});

describe("unscaledAnchor", () => {
  it("is null without a trigger, so Base UI keeps its own anchor", () => {
    expect(unscaledAnchor(null)).toBeNull();
  });

  it("measures the trigger unscaled and keeps it as the element Floating UI watches", () => {
    const element = box(pressed, { transform: "matrix(0.96, 0, 0, 0.96, 0, 0)", transformOrigin: "20px 18px" });
    const anchor = unscaledAnchor(element)!;
    expect(anchor.contextElement).toBe(element);
    expect(anchor.getBoundingClientRect().width).toBeCloseTo(40, 6);
  });
});
