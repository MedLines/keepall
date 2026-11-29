// Right-to-left layouts, loaded by oxlint.config.ts as the "rtl" JS plugin.
// A physical side (left/right) stays put when <html dir="rtl"> mirrors the page. Flags physical Tailwind classes in
// string literals and suggests the logical class. Deliberate ones (media controls, centring, measured geometry) carry
// a disable comment that says why.

const PHYSICAL_VALUE = String.raw`(?:\d+(?:\.\d+)?|px|full|auto|\d+/\d+|\[[^\]\s]+\]|\([^)\s]+\))`;
const NAMED_VALUE = String.raw`(?:${PHYSICAL_VALUE}|[a-z][\w-]*)`;
const SIDE = { l: "s", r: "e" };
const CORNER = { tl: "ss", tr: "se", bl: "es", br: "ee", l: "s", r: "e" };
const PHYSICAL_CLASSES = [
  [new RegExp(String.raw`^(-?)(m|p)([lr])-(${NAMED_VALUE})$`), (m) => `${m[1]}${m[2]}${SIDE[m[3]]}-${m[4]}`],
  [new RegExp(String.raw`^(-?)scroll-(m|p)([lr])-(${NAMED_VALUE})$`), (m) => `${m[1]}scroll-${m[2]}${SIDE[m[3]]}-${m[4]}`],
  [new RegExp(String.raw`^(-?)(left|right)-(${PHYSICAL_VALUE})$`), (m) => `${m[1]}${m[2] === "left" ? "start" : "end"}-${m[3]}`],
  [/^text-(left|right)$/, (m) => `text-${m[1] === "left" ? "start" : "end"}`],
  [/^rounded-(tl|tr|bl|br|l|r)(-.+)?$/, (m) => `rounded-${CORNER[m[1]]}${m[2] ?? ""}`],
  [/^border-([lr])(-.+)?$/, (m) => `border-${SIDE[m[1]]}${m[2] ?? ""}`],
  [/^float-(left|right)$/, (m) => `float-${m[1] === "left" ? "start" : "end"}`],
  [/^clear-(left|right)$/, (m) => `clear-${m[1] === "left" ? "start" : "end"}`],
];
// Classes with no logical twin: fine when the same string also gives the right-to-left counterpart.
const NEEDS_RTL_PARTNER = [
  [/^-?translate-x-/, /(^|\s)rtl:\S*translate-x-/, "an rtl: translate-x counterpart (rtl:translate-x-… for -translate-x-…)"],
  [/^origin-(?:\S+-)?(?:left|right)$/, /(^|\s)rtl:\S*origin-/, "an rtl:origin-… counterpart"],
  [/^space-x-/, /(^|\s)rtl:space-x-reverse/, "gap-*, or rtl:space-x-reverse"],
];

const noPhysicalDirection = {
  meta: { type: "problem", schema: [], messages: {
    logical: "\"{{className}}\" is a physical side and will not mirror in right-to-left languages. Use \"{{logical}}\". If it must stay physical (media controls, centring, measured geometry), add a disable comment that says why. See \"Right-to-left layouts\" in docs/interface-conventions.md.",
    partner: "\"{{className}}\" moves along the physical x axis and will not mirror in right-to-left languages. Add {{partner}}, or a disable comment that says why it must not mirror. See \"Right-to-left layouts\" in docs/interface-conventions.md.",
  } },
  create(context) {
    function check(node, text) {
      if (!/(left|right|[mp][lr]-|-[lr]\b|-[tb][lr]\b|translate-x|space-x)/.test(text)) return;
      for (const token of text.split(/\s+/)) {
        const utility = token.slice(token.lastIndexOf(":") + 1).replace(/^!|!$/g, "");
        if (/(^|:)(rtl|ltr):/.test(token)) continue;
        const physical = PHYSICAL_CLASSES.find(([pattern]) => pattern.test(utility));
        if (physical) {
          const logical = token.slice(0, token.length - utility.length - (token.endsWith("!") ? 1 : 0)) + physical[1](utility.match(physical[0]));
          context.report({ node, messageId: "logical", data: { className: token, logical } });
          continue;
        }
        const motion = NEEDS_RTL_PARTNER.find(([pattern]) => pattern.test(utility));
        if (motion && !motion[1].test(text)) context.report({ node, messageId: "partner", data: { className: token, partner: motion[2] } });
      }
    }
    return {
      Literal(node) { if (typeof node.value === "string") check(node, node.value); },
      TemplateElement(node) { check(node, node.value.raw); },
    };
  },
};

const plugin = { meta: { name: "rtl" }, rules: { "no-physical-direction": noPhysicalDirection } };

export default plugin;
