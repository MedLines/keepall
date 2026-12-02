import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// Runs keepall/scroll-container (lint/keepall-plugin.mjs) through Oxlint on small fixtures.
const dir = mkdtempSync(path.join(tmpdir(), "keepall-scroll-lint-"));
const plugin = path.join(process.cwd(), "lint/keepall-plugin.mjs");
writeFileSync(path.join(dir, ".oxlintrc.json"), JSON.stringify({
  categories: { correctness: "off" },
  jsPlugins: [{ name: "keepall", specifier: plugin }],
  rules: { "keepall/scroll-container": "error" },
}));

const FIXTURES: Record<string, string> = {
  plain: `export const A = () => <div className="min-h-0 flex-1 overflow-y-auto">x</div>;`,
  everyAxis: `export const A = () => <div className="overflow-auto overflow-scroll overflow-x-auto overflow-x-scroll overflow-y-scroll">x</div>;`,
  prefixed: `export const A = () => <div className="sm:overflow-y-auto max-sm:!overflow-x-scroll [&>div]:overflow-auto">x</div>;`,
  helpers: `export const A = () => <div className={cn("p-2", open && \`flex \${x} overflow-y-auto\`)}>x</div>;`,
  styleMap: `export const styles = { list: "flex flex-col overflow-auto" };\nexport const SCROLL = "min-h-0 overflow-y-auto";`,
  viewportClass: `export const A = () => <ScrollArea viewportClassName="overflow-y-auto scroll-fade">x</ScrollArea>;`,
  allowed: `export const A = () => <div className="overflow-hidden overflow-visible overflow-clip overflow-x-hidden overflow-y-clip overflow-ellipsis">x</div>;`,
  menu: `export const A = () => <Menu.Popup className="overflow-hidden"><div className="ui-scrollbar-hidden scroll-fade min-h-0 overflow-y-auto">x</div></Menu.Popup>;`,
  menuBar: `export const A = () => <Menu.Popup className="overflow-hidden"><div className="min-h-0 overflow-y-auto">x</div></Menu.Popup>;`,
  contextMenu: `export const A = () => <ContextMenu.Popup><div className={cn("overflow-y-auto")}>x</div></ContextMenu.Popup>;`,
  hiddenBar: `export const A = () => <div className="ui-scrollbar-hidden flex overflow-x-auto">x</div>;`,
  disabled: `// oxlint-disable-next-line keepall/scroll-container -- the page-level dialog scroller.\nexport const A = () => <div className="overflow-y-auto">x</div>;`,
  importSource: `import x from "./overflow-auto";\nexport { x };`,
};

for (const [name, source] of Object.entries(FIXTURES)) writeFileSync(path.join(dir, `${name}.tsx`), source);

type Diagnostic = { message: string; code: string; filename: string };
function run(): Diagnostic[] {
  const oxlint = path.join(process.cwd(), "node_modules/.bin/oxlint");
  let output: string;
  try {
    output = execFileSync(oxlint, ["-c", path.join(dir, ".oxlintrc.json"), "-f", "json", dir], { encoding: "utf8" });
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }
  return (JSON.parse(output) as { diagnostics: Diagnostic[] }).diagnostics;
}

const diagnostics = run();
const reported = (fixture: string) => diagnostics.filter((item) => path.basename(item.filename) === `${fixture}.tsx`);
const classes = (fixture: string) => reported(fixture).map((item) => item.message.match(/^"([^"]+)"/)?.[1]).sort();

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("keepall/scroll-container", () => {
  it("rejects a native scroller and names the scroll parts", () => {
    expect(classes("plain")).toEqual(["overflow-y-auto"]);
    expect(reported("plain")[0].code).toBe("keepall(scroll-container)");
    for (const part of ["ScrollArea (@/components/ui/primitives/scroll-area)", "ScrollPanel (@/components/ui/primitives/scroll-panel)", "ScrollTextarea (@/components/ui/primitives/scroll-textarea)"]) {
      expect(reported("plain")[0].message).toContain(part);
    }
  });

  it("covers both axes, auto and scroll", () => {
    expect(classes("everyAxis")).toEqual(["overflow-auto", "overflow-scroll", "overflow-x-auto", "overflow-x-scroll", "overflow-y-scroll"]);
  });

  it("sees through responsive, state and important prefixes", () => {
    expect(classes("prefixed")).toEqual(["[&>div]:overflow-auto", "max-sm:!overflow-x-scroll", "sm:overflow-y-auto"]);
  });

  it("reads cn() arguments, template strings, style maps and exported consts", () => {
    expect(classes("helpers")).toEqual(["overflow-y-auto"]);
    expect(classes("styleMap")).toEqual(["overflow-auto", "overflow-y-auto"]);
    expect(classes("viewportClass")).toEqual(["overflow-y-auto"]);
  });

  it("allows overflow values that do not scroll", () => {
    expect(reported("allowed")).toEqual([]);
  });

  it("fails a menu scroller that shows its bar, and allows one that hides it", () => {
    expect(reported("menu")).toEqual([]);
    expect(classes("menuBar")).toEqual(["overflow-y-auto"]);
    expect(classes("contextMenu")).toEqual(["overflow-y-auto"]);
  });

  it("allows a scroller whose scrollbar is hidden, a disable comment with a reason, and module paths", () => {
    expect(reported("hiddenBar")).toEqual([]);
    expect(reported("disabled")).toEqual([]);
    expect(reported("importSource")).toEqual([]);
  });
});
