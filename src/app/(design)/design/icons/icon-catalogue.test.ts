import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import * as shellIcons from "@/components/ui/icons";
import { ICONS_LEFT_OUT, readIconCatalogue, readIconMetrics } from "./icon-catalogue";

const source = readFileSync(join(process.cwd(), "src/components/ui/icons.tsx"), "utf8");

test("the catalogue reads every exported icon but the brand mark", () => {
  const exported = Object.keys(shellIcons).filter((name) => name.endsWith("Icon") && !ICONS_LEFT_OUT.includes(name));
  expect(readIconCatalogue(source).map((entry) => entry.name).sort()).toEqual(exported.sort());
});

test("marks the glyphs that mirror in right-to-left layouts", () => {
  const mirrored = readIconCatalogue(source).filter((entry) => entry.mirrors).map((entry) => entry.name);
  expect(mirrored.sort()).toEqual(["ArrowLeftIcon", "ArrowRightIcon", "PanelIcon", "SidebarChevronIcon", "UndoIcon"]);
});

test("reads the glyph size and stroke", () => {
  expect(readIconMetrics(source)).toEqual({ size: 18, stroke: 1.5 });
});
