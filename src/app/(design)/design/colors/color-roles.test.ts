import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { COLOR_GROUPS, readColorRoles } from "./color-roles";

const css = readFileSync(join(process.cwd(), "src/app/styles/tokens.css"), "utf8");

test("every colour role in tokens.css is in exactly one group", () => {
  const roles = readColorRoles(css).map((role) => role.name);
  const grouped: string[] = Object.values(COLOR_GROUPS).flat();
  expect([...grouped].sort()).toEqual([...roles].sort());
  expect(new Set(grouped).size).toBe(grouped.length);
});

test("reads light and dark values as names or short values", () => {
  const roles = Object.fromEntries(readColorRoles(css).map((role) => [role.name, role]));
  expect(roles["text-primary"]).toMatchObject({ name: "text-primary", light: "neutral-800", dark: "paper", darkValue: "var(--paper)" });
  expect(roles["item-pdf"].dark).toBe("item-pdf-on-media");
  expect(roles["bg-overlay"].light).toBe(roles["bg-overlay"].dark);
  expect(roles["bg-active"].light).toBe("oklch(0 0 0 / 0.05)");
});
