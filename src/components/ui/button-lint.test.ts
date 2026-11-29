import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// Runs the keepall button rules (lint/keepall-plugin.mjs) through Oxlint on small fixtures.
const dir = mkdtempSync(path.join(tmpdir(), "keepall-button-lint-"));
const plugin = path.join(process.cwd(), "lint/keepall-plugin.mjs");
writeFileSync(path.join(dir, ".oxlintrc.json"), JSON.stringify({
  categories: { correctness: "off" },
  jsPlugins: [{ name: "keepall", specifier: plugin }],
  rules: { "keepall/button-class": "error", "keepall/button-icon-size": "error" },
}));

const FIXTURES: Record<string, string> = {
  placement: `export const A = () => <Button size="lg" className="mt-2 w-full min-w-0 flex-1 self-end justify-self-start order-2 relative z-10 max-sm:hidden text-start">Save</Button>;`,
  height: `export const A = () => <Button className="h-10">Save</Button>;`,
  padding: `export const A = () => <Button className="px-3">Save</Button>;`,
  gap: `export const A = () => <Button className="gap-2">Save</Button>;`,
  type: `export const A = () => <Button className="text-sm font-semibold">Save</Button>;`,
  radius: `export const A = () => <IconButton aria-label="Close" className="rounded-full" />;`,
  colour: `export const A = () => <Button className="hover:bg-bg-raised text-text-primary border-border-danger">Save</Button>;`,
  iconWidth: `export const A = () => <IconButton aria-label="Close" className="w-auto" />;`,
  objectForm: `const c = buttonClassName({ size: "sm", className: cn("ms-2", open && \`py-1 \${x}\`) });`,
  iconObjectForm: `const c = iconButtonClassName({ className: "size-6" });`,
  comparison: `const c = buttonClassName({ className: variant === "bg-x" ? "mt-1" : "" });`,
  iconChild: `export const A = () => <Button><PlusIcon className="size-4" /><span>Add</span></Button>;`,
  iconChildOfCall: `export const A = () => <a className={buttonClassName({ size: "lg" })}><ArrowLeftIcon className="h-5 w-5" /><span>Back</span></a>;`,
  iconChildOfConst: `const B = iconButtonClassName({ size: "sm" });\nexport const A = () => <button className={B}>{open ? <CloseIcon className="size-3" /> : <MoreIcon />}</button>;`,
  iconPlacement: `export const A = () => <Button><PlusIcon className="shrink-0" /><span className="truncate">Add</span></Button>;`,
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

describe("keepall/button-class", () => {
  it("allows placement classes", () => {
    expect(reported("placement")).toEqual([]);
    expect(reported("comparison")).toEqual([]);
  });

  it("rejects height, padding, gap, type, radius and colour, naming the fix", () => {
    expect(reported("height")[0].message).toContain("the size prop sets the height (sm 32px, md 36px or lg 44px)");
    expect(reported("padding")[0].message).toContain("the size prop sets the padding");
    expect(reported("gap")[0].message).toContain("the size prop sets the 6px icon gap");
    expect(classes("type")).toEqual(["font-semibold", "text-sm"]);
    expect(reported("type")[0].message).toContain("the size prop sets the type");
    expect(reported("radius")[0].message).toContain("every button is a pill");
    expect(classes("colour")).toEqual(["border-border-danger", "hover:bg-bg-raised", "text-text-primary"]);
    expect(reported("colour")[0].message).toContain("the variant prop sets the colour");
  });

  it("keeps icon buttons square", () => {
    expect(reported("iconWidth")[0].message).toContain("the size prop makes an icon button a square");
  });

  it("reads the object argument, cn() calls and template strings", () => {
    expect(classes("objectForm")).toEqual(["py-1"]);
    expect(classes("iconObjectForm")).toEqual(["size-6"]);
  });
});

describe("keepall/button-icon-size", () => {
  it("rejects sizing an icon inside a button", () => {
    expect(classes("iconChild")).toEqual(["size-4"]);
    expect(reported("iconChild")[0].code).toBe("keepall(button-icon-size)");
    expect(classes("iconChildOfCall")).toEqual(["h-5", "w-5"]);
    expect(classes("iconChildOfConst")).toEqual(["size-3"]);
  });

  it("allows other icon classes", () => {
    expect(reported("iconPlacement")).toEqual([]);
  });
});
