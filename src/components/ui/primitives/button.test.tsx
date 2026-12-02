import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlusIcon } from "@/components/ui/primitives/icons";
import { Button, buttonClassName, iconButtonClassName } from "./button";

const componentsCss = readFileSync(path.join(process.cwd(), "src/app/styles/components.css"), "utf8");

describe("icon-side button padding", () => {
  it("gives every size the .ui-button padding rule, and has no caller-sized escape hatch", () => {
    for (const size of ["xs", "sm", "md", "lg"] as const) expect(buttonClassName({ size }).split(" ")).toContain("ui-button");
    expect(componentsCss).not.toContain("@utility button-px");
  });

  it("sets text-side padding, icon-side padding and the gap as three per-size values", () => {
    expect(componentsCss).toMatch(/\.ui-button \{\s*--button-height: calc\(var\(--spacing\) \* 9\);\s*--button-px: calc\(var\(--spacing\) \* 3\);\s*--button-icon-px: calc\(var\(--spacing\) \* 2\.5\);\s*--button-gap: calc\(var\(--spacing\) \* 1\.5\);\s*--button-icon: calc\(var\(--spacing\) \* 4\);[^}]*padding-inline: var\(--button-px\);\s*padding-block: calc\(var\(--spacing\) \* 1\.25\);\s*column-gap: var\(--button-gap\);/);
    expect(componentsCss).toContain(".ui-button-sm { --button-height: calc(var(--spacing) * 8); }");
    expect(componentsCss).toContain(".ui-button-md { --button-height: calc(var(--spacing) * 9); }");
    expect(componentsCss).toMatch(/\.ui-button-lg \{\s*--button-height: calc\(var\(--spacing\) \* 11\);\s*--button-px: calc\(var\(--spacing\) \* 4\);\s*--button-icon-px: calc\(var\(--spacing\) \* 3\);\s*--button-icon: calc\(var\(--spacing\) \* 4\.5\);\s*font-size: var\(--text-base\);/);
    expect(componentsCss).toContain(".ui-button:has(> svg:first-child + :not(.sr-only, .hidden)) { padding-inline-start: var(--button-icon-px); }");
    expect(componentsCss).toContain(".ui-button:has(> :not(.sr-only, .hidden) + svg:last-child) { padding-inline-end: var(--button-icon-px); }");
  });

  it("draws xs at 28px with 10px and 8px sides, a 4px gap, 12px type and a 14px icon", () => {
    expect(buttonClassName({ size: "xs" }).split(" ")).toContain("ui-button-xs");
    expect(componentsCss).toMatch(/\.ui-button-xs \{\s*--button-height: calc\(var\(--spacing\) \* 7\);\s*--button-px: calc\(var\(--spacing\) \* 2\.5\);\s*--button-icon-px: calc\(var\(--spacing\) \* 2\);\s*--button-gap: var\(--spacing\);\s*--button-icon: calc\(var\(--spacing\) \* 3\.5\);\s*font-size: var\(--text-xs\);/);
  });

  it("gives ghost and overlay their own surface on .ui-control", () => {
    expect(buttonClassName({ variant: "ghost" }).split(" ")).toEqual(expect.arrayContaining(["ui-control", "ui-ghost"]));
    expect(iconButtonClassName({ variant: "overlay" }).split(" ")).toEqual(expect.arrayContaining(["ui-control", "ui-overlay"]));
    expect(componentsCss).toContain("color: var(--button-ghost-ink, var(--color-text-secondary));");
    expect(componentsCss).toContain("background: color-mix(in oklab, var(--color-bg-surface) 95%, transparent);");
  });

  it("gives secondary its own fill and edge, leaving a chosen chip's state alone", () => {
    expect(buttonClassName().split(" ")).toEqual(expect.arrayContaining(["ui-control", "ui-secondary"]));
    expect(iconButtonClassName({ variant: "ghost" }).split(" ")).not.toContain("ui-secondary");
    expect(componentsCss).toMatch(/\.ui-control\.ui-secondary:not\(\.ui-selected, \.ui-button-xs\) \{\s*border-color: var\(--color-border-button-secondary\);\s*background: var\(--color-bg-button-secondary\);/);
  });

  it("scales the narrow-glyph margin with the icon size", () => {
    expect(componentsCss).toContain("round(calc((var(--glyph-ink) - 21.5) / 48 * var(--button-icon)), 1px)");
  });

  it("makes icon buttons squares at the text heights", () => {
    expect(iconButtonClassName({ size: "sm" }).split(" ")).toContain("size-8");
    expect(iconButtonClassName({ size: "md" }).split(" ")).toContain("size-9");
    expect(iconButtonClassName({ size: "lg" }).split(" ")).toContain("size-11");
  });

  it("wraps bare text so the rule can see which side the icon is on", () => {
    render(<Button><PlusIcon />Save item</Button>);
    const button = screen.getByRole("button", { name: "Save item" });
    expect(button.firstElementChild?.tagName.toLowerCase()).toBe("svg");
    expect(button.lastElementChild?.tagName.toLowerCase()).toBe("span");
    expect(button.lastElementChild?.textContent).toBe("Save item");
  });

  it("leaves element children as they are", () => {
    render(<Button><span data-testid="label">Done</span></Button>);
    expect(screen.getByTestId("label").parentElement?.tagName.toLowerCase()).toBe("button");
  });
});
