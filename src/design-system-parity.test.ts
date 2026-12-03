import { expect, test } from "vitest";
import { checkParity, exitCode, formatReport } from "../scripts/design-system/parity-check.mjs";

type Prop = { name: string; type: string; values?: string[]; default?: string; required?: boolean };
type Row = { status: string; area: string; subject: string; detail: string; fix: string };

const codeComponent = (name: string, props: Prop[] = [], storybookId = `ui-primitives-${name.toLowerCase()}`) =>
  ({ name, storybookId, purpose: `${name} does one thing.`, props });
const figmaComponent = (name: string, properties: object[] = []) =>
  ({ name, type: "COMPONENT_SET", nodeId: "1:2", description: `${name} does one thing.`, properties });
const variant = (name: string, options: string[], defaultValue = options[0]) => ({ type: "VARIANT", name, options, default: defaultValue });
const enumProp = (name: string, values: string[], extra: Partial<Prop> = {}): Prop => ({ name, type: "enum", values, ...extra });

type Fixture = {
  code?: ReturnType<typeof codeComponent>[];
  figma?: ReturnType<typeof figmaComponent>[];
  config?: Record<string, unknown>;
  tokens?: Record<string, object>;
  variables?: object[];
};

function check({ code = [], figma = [], config = {}, tokens = {}, variables = [] }: Fixture): Row[] {
  const { variables: variableConfig, ...rest } = config as { variables?: object };
  return checkParity({
    code: { components: code, icons: [], tokens: { values: tokens, otherSources: {} } },
    figma: { components: figma, icons: [], variables },
    config: {
      components: [],
      ignoreFigmaPropertiesEverywhere: {},
      figmaWithoutCodeComponent: {},
      codeWithoutFigmaComponent: {},
      ...rest,
      variables: { gapNamePrefixes: {}, gapNames: {}, codeOnlyTokens: {}, ...variableConfig },
    },
  });
}

const find = (rows: Row[], area: string, subject: string) => rows.filter((row) => row.area === area && row.subject === subject);
const statusOf = (rows: Row[], area: string, subject: string) => find(rows, area, subject).map((row) => row.status);

test("components pair by name, and unpaired ones are drift unless the config lists them", () => {
  const rows = check({
    code: [codeComponent("Button"), codeComponent("Orphan"), codeComponent("Provider"), codeComponent("Card")],
    figma: [figmaComponent("Button"), figmaComponent("Stray"), figmaComponent("Sketch"), figmaComponent("Card tile")],
    config: {
      components: [{ code: "Card", figma: "Card tile" }],
      codeWithoutFigmaComponent: { Provider: "non-visual-components" },
      figmaWithoutCodeComponent: { Sketch: "Drawn for reference." },
    },
  });
  expect(statusOf(rows, "component", "Button")).toEqual(["green"]);
  expect(statusOf(rows, "description", "Button")).toEqual(["green"]);
  expect(statusOf(rows, "component", "Orphan")).toEqual(["red"]);
  expect(statusOf(rows, "component", "Stray")).toEqual(["red"]);
  expect(find(rows, "component", "Provider")).toEqual([
    { status: "gap", area: "component", subject: "Provider", detail: "Not drawn in Figma.", fix: "GAPS.md#non-visual-components" },
  ]);
  expect(find(rows, "component", "Card")[0]).toMatchObject({ status: "red", detail: 'Figma calls it "Card tile".' });
});

test("variant properties, values and defaults are green when they match and red when they differ", () => {
  const rows = check({
    code: [
      codeComponent("Button", [
        enumProp("variant", ["primary", "secondary"], { default: "secondary" }),
        enumProp("size", ["sm", "md"], { default: "md" }),
        enumProp("tone", ["calm", "loud"]),
        enumProp("align", ["start", "end"], { default: "start" }),
      ]),
    ],
    figma: [
      figmaComponent("Button", [
        variant("variant", ["primary", "secondary"], "secondary"),
        variant("size", ["sm", "lg"], "sm"),
        variant("tone", ["calm", "loud"], "calm"),
        variant("Align", ["start", "end"], "start"),
        variant("Extra", ["a", "b"]),
      ]),
    ],
  });
  expect(statusOf(rows, "property", "Button.variant")).toEqual(["green"]);
  expect(statusOf(rows, "values", "Button.variant")).toEqual(["green"]);
  expect(statusOf(rows, "default", "Button.variant")).toEqual(["green"]);

  expect(find(rows, "values", "Button.size")[0]).toMatchObject({ status: "red", fix: 'Rename or remove Figma values "lg"; add "md".' });
  expect(find(rows, "default", "Button.size")[0]).toMatchObject({ status: "red", detail: 'code "md" vs Figma "sm".' });

  expect(find(rows, "default", "Button.tone")[0]).toMatchObject({ status: "red", detail: 'Code exposes no default; Figma defaults to "calm".' });
  expect(find(rows, "property", "Button.align")[0]).toMatchObject({ status: "red", detail: 'Figma spells it "Align".' });
  expect(find(rows, "property", "Button.Extra")[0]).toMatchObject({ status: "red", detail: "Figma variant with no code prop (a, b)." });
});

test("a code prop with no Figma variant is drift", () => {
  const rows = check({ code: [codeComponent("Chip", [enumProp("size", ["sm", "md"], { default: "sm" })])], figma: [figmaComponent("Chip")] });
  expect(find(rows, "property", "Chip.size")[0]).toMatchObject({ status: "red", fix: 'Add a "size" variant property with values sm, md.' });
});

test("a required prop with no default is green against any Figma default", () => {
  const rows = check({
    code: [codeComponent("Badge", [enumProp("kind", ["link", "note"], { required: true })])],
    figma: [figmaComponent("Badge", [variant("kind", ["link", "note"], "note")])],
  });
  expect(find(rows, "default", "Badge.kind")).toEqual([
    { status: "green", area: "default", subject: "Badge.kind", detail: 'Required in code; Figma shows "note".', fix: "" },
  ]);
});

test("configured property and value gaps are reported as gaps, not compared", () => {
  const rows = check({
    code: [codeComponent("Button", [enumProp("size", ["sm", "none"], { default: "sm" }), enumProp("tooltipSide", ["top", "bottom"])])],
    figma: [figmaComponent("Button", [variant("size", ["sm"]), variant("State", ["Rest", "Hover"]), variant("Icon", ["Start", "None"])])],
    config: {
      components: [{ code: "Button", ignoreCodeValues: { size: { none: "caller-sized-variants" } }, ignoreFigmaProperties: { Icon: "content-slots" }, ignoreCodeProps: { tooltipSide: "props-with-no-design-value" } }],
      ignoreFigmaPropertiesEverywhere: { State: "interaction-states" },
    },
  });
  expect(find(rows, "values", "Button.size=none")[0]).toMatchObject({ status: "gap", fix: "GAPS.md#caller-sized-variants" });
  expect(statusOf(rows, "values", "Button.size")).toEqual(["green"]);
  expect(find(rows, "property", "Button.State")[0]).toMatchObject({ status: "gap", fix: "GAPS.md#interaction-states" });
  expect(find(rows, "property", "Button.Icon")[0]).toMatchObject({ status: "gap", fix: "GAPS.md#content-slots" });
  expect(find(rows, "property", "Button.tooltipSide")).toEqual([]);
  expect(exitCode(rows)).toBe(0);
});

test("the story id prefix rule marks every unpaired component under it as a gap", () => {
  const rows = check({
    code: [
      codeComponent("SortMenu", [], "design-site-selectexamples"),
      codeComponent("TokenCard", [], "design-site-tokens"),
      codeComponent("Tabs", [], "design-site-tabs"),
      codeComponent("Loose", [], "ui-composed-loose"),
      codeComponent("Special", [], "design-site-special"),
    ],
    figma: [figmaComponent("Tabs")],
    config: { codeWithoutFigmaComponent: { Special: "app-screens" }, codeWithoutFigmaStoryIdPrefixes: { "design-site-": "design-site-examples" } },
  });
  expect(find(rows, "component", "Special")).toEqual([{ status: "gap", area: "component", subject: "Special", detail: "Not drawn in Figma.", fix: "GAPS.md#app-screens" }]);
  expect(rows.filter((row) => row.area === "config")).toEqual([]);
  for (const name of ["SortMenu", "TokenCard"]) {
    expect(find(rows, "component", name)).toEqual([{ status: "gap", area: "component", subject: name, detail: "Not drawn in Figma.", fix: "GAPS.md#design-site-examples" }]);
  }
  expect(statusOf(rows, "component", "Tabs")).toEqual(["green"]);
  expect(statusOf(rows, "component", "Loose")).toEqual(["red"]);
});

test("config entries that no longer match anything are drift", () => {
  const rows = check({
    code: [codeComponent("Button"), codeComponent("Demo", [], "design-site-demo")],
    figma: [figmaComponent("Button"), figmaComponent("Sketch")],
    tokens: { "--color-ink": { value: "#000000" }, "--color-used": { value: "#ffffff" } },
    variables: [{ collection: "Primitives", modes: ["Value"], variables: [{ name: "white", codeSyntax: "var(--color-used)", type: "COLOR", values: { Value: [1, 1, 1, 1] } }] }],
    config: {
      codeWithoutFigmaComponent: { Gone: "app-screens", Button: "app-screens", Demo: "design-site-examples" },
      codeWithoutFigmaStoryIdPrefixes: { "design-site-": "design-site-examples", "old-section-": "app-screens" },
      figmaWithoutCodeComponent: { Sketch: "Drawn for reference.", Vanished: "Drawn for reference.", Button: "Drawn for reference." },
      variables: { gapNamePrefixes: { "render/": "superellipse-corners" }, gapNames: { "radius/card": "card-radius-fallback" }, codeOnlyTokens: { "--color-ink": "utility-aliases", "--color-gone": "utility-aliases", "--color-used": "utility-aliases" } },
    },
  });
  const config = Object.fromEntries(rows.filter((row) => row.area === "config").map((row) => [row.subject, row.detail]));
  expect(config).toEqual({
    "codeWithoutFigmaComponent.Gone": "No code component has this name.",
    "codeWithoutFigmaComponent.Button": "It now pairs with a Figma component.",
    "codeWithoutFigmaComponent.Demo": 'Already covered by the "design-site-" story id prefix.',
    "codeWithoutFigmaStoryIdPrefixes.old-section-": "No unpaired code component has a Storybook id with this prefix.",
    "figmaWithoutCodeComponent.Vanished": "No Figma component has this name.",
    "figmaWithoutCodeComponent.Button": "It now pairs with a code component.",
    "variables.gapNamePrefixes.render/": "No Figma variable has a name with this prefix.",
    "variables.gapNames.radius/card": "No Figma variable has this name.",
    "variables.codeOnlyTokens.--color-gone": "No code token has this name.",
    "variables.codeOnlyTokens.--color-used": "A Figma variable now points at it.",
  });
  expect(rows.filter((row) => row.area === "config").every((row) => row.status === "red" && row.fix === "Remove the entry from parity.config.json.")).toBe(true);
  expect(exitCode(rows)).toBe(1);
});

test("known Figma-only components are reported as known and are not drift", () => {
  const rows = check({ figma: [figmaComponent("Search field")], config: { figmaWithoutCodeComponent: { "Search field": "Inline in the top bar." } } });
  expect(find(rows, "component", "Search field")).toEqual([
    { status: "known", area: "component", subject: "Search field", detail: "Figma only: Inline in the top bar.", fix: "" },
  ]);
  expect(exitCode(rows)).toBe(0);
});

test("variables match code tokens per mode, and unlisted design tokens are drift", () => {
  const rows = check({
    tokens: { "--radius-pill": { value: "0.5rem" }, "--color-bg": { light: "#ffffff", dark: "#000000" }, "--color-extra": { value: "#123456" } },
    variables: [
      { collection: "Primitives", modes: ["Value"], variables: [{ name: "radius/pill", codeSyntax: "var(--radius-pill)", type: "FLOAT", values: { Value: 8 } }] },
      { collection: "Theme", modes: ["light", "dark"], variables: [{ name: "bg", codeSyntax: "var(--color-bg)", type: "COLOR", values: { light: [1, 1, 1, 1], dark: [1, 1, 1, 1] } }] },
    ],
  });
  expect(statusOf(rows, "variable", "radius/pill")).toEqual(["green"]);
  expect(find(rows, "variable", "bg")[0]).toMatchObject({ status: "red", detail: "dark: code rgba(0 0 0 / 1) vs Figma rgba(255 255 255 / 1)" });
  expect(statusOf(rows, "token", "--color-extra")).toEqual(["red"]);
});

test("the exit code is non-zero only when a row is drift, and the report counts each status", () => {
  const clean = check({ code: [codeComponent("Button")], figma: [figmaComponent("Button")] });
  expect(exitCode(clean)).toBe(0);
  const drift = check({ code: [codeComponent("Button")] });
  expect(exitCode(drift)).toBe(1);

  const report = formatReport(drift).join("\n");
  expect(report).toContain("Missing in Figma.");
  expect(report).toMatch(/0 match .* 1 drift .* 0 pending .* 0 gap .* 0 known/);
  expect(formatReport(clean).join("\n")).not.toContain("Name matches.");
  expect(formatReport(clean, { showAll: true }).join("\n")).toContain("Name matches.");
});
