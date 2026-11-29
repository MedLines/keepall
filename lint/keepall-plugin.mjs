// Keepall's own design-system rules, loaded by oxlint.config.ts as the "keepall" JS plugin.
// Oxlint runs ESLint-style rules, so `create(context)` and esquery selectors work as in ESLint.

const CONVENTIONS = "docs/interface-conventions.md";

// A buttonClassName() element that mixes an icon with bare text: CSS can't see a text node, so the
// icon-side padding rule (.ui-button in components.css) can't tell which side the icon is on.
const buttonTextElement = {
  meta: { type: "problem", schema: [], messages: { wrap: "Wrap this button's text in a <span> so the icon-side padding rule can see which side the icon is on (Button does this itself)." } },
  create(context) {
    const usesButtonClassName = (opening) => opening.attributes.some((attr) => attr.type === "JSXAttribute" && attr.name.name === "className"
      && attr.value?.type === "JSXExpressionContainer" && attr.value.expression.type === "CallExpression" && attr.value.expression.callee.name === "buttonClassName");
    return {
      JSXElement(node) {
        if (!usesButtonClassName(node.openingElement)) return;
        const hasIcon = node.children.some((child) => child.type === "JSXElement" && /Icon$/.test(child.openingElement.name.name ?? ""));
        const text = node.children.find((child) => child.type === "JSXText" && /\S/.test(child.value));
        if (hasIcon && text) context.report({ node: text, messageId: "wrap" });
      },
    };
  },
};

// Reports every node a selector matches, with that selector's message.
function selectorRule(description, entries) {
  return {
    meta: { type: "problem", schema: [], docs: { description } },
    create(context) {
      return Object.fromEntries(entries.map(({ selector, message }) => [selector, (node) => context.report({ node, message })]));
    },
  };
}

// Buttons: the size (sm, md, lg) sets height, padding, gap, type and icon, and the variant sets colour
// (components.css .ui-button, .ui-icon-button, .ui-control). A className may only place the button: margin,
// width (text buttons), flex or grid placement, alignment, order, position, z, visibility.
const BUTTON_COMPONENTS = new Set(["Button", "IconButton"]);
const BUTTON_FUNCTIONS = new Set(["buttonClassName", "iconButtonClassName"]);
const SIZES = "sm 32px, md 36px or lg 44px";

// The utility a class applies once its variants (hover:, max-sm:, [&>svg]:) and important marks are removed.
function utilityOf(token) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const char = token[i];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) start = i + 1;
  }
  return token.slice(start).replace(/^!|!$/g, "").replace(/^-/, "");
}

const TEXT_LAYOUT = /^text-(left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/;
// Each entry: what the class tries to set, and what sets it instead. `icon` entries apply to IconButton only.
const BUTTON_DENY = [
  { test: /^(h|min-h|max-h|size)-/, fix: `the size prop sets the height (${SIZES})` },
  { test: /^(w|min-w|max-w)-/, icon: true, fix: `the size prop makes an icon button a square (${SIZES})` },
  { test: /^(p|px|py|ps|pe|pt|pb|pl|pr|button-px)-/, fix: "the size prop sets the padding (sm and md 12px text side, 10px icon side; lg 16px and 12px)" },
  { test: /^(gap|gap-x|gap-y|space-x|space-y)-/, fix: "the size prop sets the 6px icon gap" },
  { test: /^(font|leading|tracking)-|^text-(xs|sm|base|lg|[0-9]?xl)(\/|$)|^text-\[(length|[0-9.]+(px|rem|em))/, fix: "the size prop sets the type (sm and md 14px, lg 16px, all medium weight)" },
  { test: /^(rounded|control-shape)(-|$)/, fix: "every button is a pill from .ui-control; drop the class" },
  { test: /^(bg|border|ring|shadow|outline|fill|stroke|from|via|to)(-|$)|^text-/, skip: TEXT_LAYOUT, fix: "the variant prop sets the colour, border and shadow (secondary, primary, danger or danger-ghost)" },
];

// String pieces inside a className expression: literals, template parts, cn() arguments, ternary branches,
// object keys. Comparison operands (x === "primary") are not classes.
function classStrings(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (node.type === "Literal" && typeof node.value === "string") out.push({ node, value: node.value });
  else if (node.type === "TemplateElement") out.push({ node, value: node.value.raw });
  else if (node.type === "BinaryExpression") return out;
  else if (node.type === "JSXElement" || node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression") return out;
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    const child = node[key];
    if (Array.isArray(child)) child.forEach((item) => classStrings(item, out));
    else if (child && typeof child.type === "string") classStrings(child, out);
  }
  return out;
}

function classNameValue(opening) {
  const attr = opening.attributes.find((item) => item.type === "JSXAttribute" && item.name.name === "className");
  return attr?.value ?? null;
}

// The call to buttonClassName() or iconButtonClassName() inside an expression, if any.
function buttonCall(node) {
  if (!node || typeof node !== "object") return null;
  if (node.type === "CallExpression" && BUTTON_FUNCTIONS.has(node.callee.name)) return node;
  if (node.type === "JSXElement" || node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression") return null;
  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    const child = node[key];
    const items = Array.isArray(child) ? child : [child];
    for (const item of items) {
      if (item && typeof item.type === "string") {
        const found = buttonCall(item);
        if (found) return found;
      }
    }
  }
  return null;
}

function reportDenied(context, strings, isIcon, component) {
  for (const { node, value } of strings) {
    for (const token of value.split(/\s+/).filter(Boolean)) {
      const utility = utilityOf(token);
      const rule = BUTTON_DENY.find((entry) => (!entry.icon || isIcon) && entry.test.test(utility) && !entry.skip?.test(utility));
      if (rule) context.report({ node, messageId: "denied", data: { className: token, component, fix: rule.fix } });
    }
  }
}

const buttonClass = {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "Buttons take height, padding, gap, type, radius and colour from their size and variant props." },
    messages: { denied: `"{{className}}" restyles {{component}}: {{fix}}. A className only places a button (margin, width, flex or grid placement, alignment, order, position). See Button in src/components/ui/button.tsx and ${CONVENTIONS}.` },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const name = node.name.name;
        if (!BUTTON_COMPONENTS.has(name)) return;
        const value = classNameValue(node);
        if (value) reportDenied(context, classStrings(value), name === "IconButton", `<${name}>`);
      },
      CallExpression(node) {
        if (!BUTTON_FUNCTIONS.has(node.callee.name)) return;
        const options = node.arguments[0];
        if (options?.type !== "ObjectExpression") return;
        const property = options.properties.find((item) => item.type === "Property" && (item.key.name ?? item.key.value) === "className");
        if (property) reportDenied(context, classStrings(property.value), node.callee.name === "iconButtonClassName", `${node.callee.name}()`);
      },
    };
  },
};

// Icons inside a button: the button's size sets the icon (.ui-button > svg, .ui-icon-button > svg).
const ICON_SIZING = /^(size|w|h|min-w|min-h|max-w|max-h)-/;
const isIconElement = (opening) => /(^svg$|Icon$)/.test(opening.name.name ?? "");

function directChildren(element) {
  const out = [];
  const visit = (node) => {
    if (!node) return;
    if (node.type === "JSXElement") out.push(node);
    else if (node.type === "JSXFragment") node.children.forEach(visit);
    else if (node.type === "JSXExpressionContainer") visit(node.expression);
    else if (node.type === "ConditionalExpression") { visit(node.consequent); visit(node.alternate); }
    else if (node.type === "LogicalExpression") visit(node.right);
  };
  element.children.forEach(visit);
  return out;
}

const buttonIconSize = {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "A button's size sets the size of its icon." },
    messages: { sized: `"{{className}}" sizes an icon inside a button: the button's size prop sets it (text buttons sm and md 16px, lg 18px; icon buttons 18px). Drop the class. See ${CONVENTIONS}.` },
  },
  create(context) {
    // Names bound to a buttonClassName() or iconButtonClassName() result (const BUTTON = iconButtonClassName(...)).
    const buttonNames = new Set();
    const usesButtonClasses = (value) => {
      if (!value) return false;
      if (buttonCall(value)) return true;
      const expression = value.type === "JSXExpressionContainer" ? value.expression : value;
      return expression.type === "Identifier" && buttonNames.has(expression.name);
    };
    return {
      VariableDeclarator(node) {
        if (node.id.type === "Identifier" && buttonCall(node.init)) buttonNames.add(node.id.name);
      },
      JSXElement(node) {
        const opening = node.openingElement;
        const isButton = BUTTON_COMPONENTS.has(opening.name.name) || usesButtonClasses(classNameValue(opening));
        if (!isButton) return;
        for (const child of directChildren(node)) {
          if (!isIconElement(child.openingElement)) continue;
          const value = classNameValue(child.openingElement);
          if (!value) continue;
          for (const { node: stringNode, value: text } of classStrings(value)) {
            for (const token of text.split(/\s+/).filter(Boolean)) {
              if (ICON_SIZING.test(utilityOf(token))) context.report({ node: stringNode, messageId: "sized", data: { className: token } });
            }
          }
        }
      },
    };
  },
};

// Interface text in attributes. oxlint.config.ts turns this on for TRANSLATED_FILES, beside react/jsx-no-literals.
const TEXT_ATTRIBUTES = "aria-label|aria-description|alt|placeholder|label|ariaLabel|content|tooltip";
const textAttribute = selectorRule("Interface text in attributes comes from the message catalogue.", [
  {
    selector: `JSXAttribute[name.name=/^(${TEXT_ATTRIBUTES})$/] > Literal[value=/[A-Za-z]/]`,
    message: `Interface text goes in src/i18n/messages/en.ts and comes from useTranslations() (src/i18n/use-translations.ts). See ${CONVENTIONS}.`,
  },
]);

const plugin = {
  meta: { name: "keepall" },
  rules: {
    "button-text-element": buttonTextElement,
    "button-class": buttonClass,
    "button-icon-size": buttonIconSize,
    "text-attribute": textAttribute,
  },
};

export default plugin;
