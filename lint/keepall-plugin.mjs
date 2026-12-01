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

// Buttons: the size (xs, sm, md, lg) sets height, padding, gap, type and icon, and the variant sets colour
// (components.css .ui-button, .ui-icon-button, .ui-control). A className may only place the button: margin,
// width (text buttons), flex or grid placement, alignment, order, position, z, visibility.
const BUTTON_COMPONENTS = new Set(["Button", "IconButton"]);
const BUTTON_FUNCTIONS = new Set(["buttonClassName", "iconButtonClassName"]);
const SIZES = "text xs 28px, sm 32px, md 36px or lg 44px; icon sm, md or lg";

// Where a class's variants (hover:, max-sm:, [&>svg]:) end.
function variantEnd(token) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i < token.length; i++) {
    const char = token[i];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) start = i + 1;
  }
  return start;
}

// The utility a class applies once its variants and important marks are removed.
const utilityOf = (token) => token.slice(variantEnd(token)).replace(/^!|!$/g, "").replace(/^-/, "");
// A variant that reaches the button's icon ([&>svg]:, [&_svg]:, *:).
const targetsIcon = (token) => /svg|\*/.test(token.slice(0, variantEnd(token)));

const TEXT_LAYOUT = /^text-(left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/;
// Each entry: what the class tries to set, and what sets it instead. `icon` entries apply to IconButton only.
const BUTTON_DENY = [
  { test: /^(h|min-h|max-h|size)-/, fix: `the size prop sets the height (${SIZES})` },
  { test: /^(w|min-w|max-w)-/, icon: true, fix: "the size prop makes an icon button a square (sm 32px, md 36px or lg 44px)" },
  { test: /^(p|px|py|ps|pe|pt|pb|pl|pr|button-px)-/, fix: "the size prop sets the padding (xs 10px text side, 8px icon side; sm and md 12px and 10px; lg 16px and 12px)" },
  { test: /^(gap|gap-x|gap-y|space-x|space-y)-/, fix: "the size prop sets the icon gap (xs 4px, sm, md and lg 6px)" },
  { test: /^(font|leading|tracking)-|^text-(xs|sm|base|lg|[0-9]?xl)(\/|$)|^text-\[(length:|[0-9.]+(px|rem|em))|^text-\(length:/, fix: "the size prop sets the type (xs 12px, sm and md 14px, lg 16px, all medium weight)" },
  { test: /^(rounded|control-shape)(-|$)/, fix: "every button is a pill from .ui-control; drop the class" },
  { test: /^(bg|border|ring|shadow|outline|fill|stroke|from|via|to)(-|$)|^text-/, skip: TEXT_LAYOUT, fix: "the variant prop sets the colour, border and shadow (secondary, primary, danger, danger-ghost, ghost for a flush control, or overlay for one over an image)" },
];
const ICON_FIX = "the size prop sets the icon size (text buttons xs 14px, sm and md 16px, lg 18px; icon buttons 18px)";

// An arbitrary property ([height:48px], [--button-px:20px]) classed as the utility that sets the same thing.
const ARBITRARY_PROPERTIES = [
  [/^(height|min-height|max-height|block-size|min-block-size|max-block-size|--button-height)$/, "h-"],
  [/^(width|min-width|max-width|inline-size|min-inline-size|max-inline-size)$/, "w-"],
  [/^(padding(-.+)?|--button-px|--button-icon-px)$/, "p-"],
  [/^(gap|column-gap|row-gap|--button-gap)$/, "gap-"],
  [/^(font(-.+)?|line-height|letter-spacing)$/, "font-"],
  [/^(border-.*radius|corner-shape)$/, "rounded"],
  [/^(color|background(-.+)?|border(-.+)?|box-shadow|outline(-.+)?|fill|stroke)$/, "bg-"],
];
function deniedRule(token, isIcon) {
  let utility = utilityOf(token);
  const property = utility.match(/^\[(--[\w-]+|[a-z-]+):/)?.[1];
  if (property === "--button-icon" || (targetsIcon(token) && ICON_SIZING.test(utility))) return { fix: ICON_FIX };
  if (property) utility = ARBITRARY_PROPERTIES.find(([test]) => test.test(property))?.[1] ?? "";
  return BUTTON_DENY.find((entry) => (!entry.icon || isIcon) && entry.test.test(utility) && !entry.skip?.test(utility));
}

// Same-file `const NAME = …` bindings, for following a className held in a variable. A name declared more than
// once in the file (shadowed, or also a let, var, function or parameter) is left out: no guessing across scopes.
const SKIP_KEYS = new Set(["parent", "loc", "range", "start", "end"]);
function constBindings(program) {
  const bindings = new Map();
  const seen = new Map();
  const declare = (name, init) => {
    seen.set(name, (seen.get(name) ?? 0) + 1);
    bindings.set(name, init);
  };
  const visit = (node) => {
    if (!node || typeof node.type !== "string") return;
    if (node.type === "VariableDeclaration") {
      for (const item of node.declarations) if (item.id.type === "Identifier") declare(item.id.name, node.kind === "const" ? item.init : null);
    } else if (node.type === "FunctionDeclaration" || node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression") {
      if (node.id) declare(node.id.name, null);
      for (const param of node.params) if (param.type === "Identifier") declare(param.name, null);
    }
    for (const key of Object.keys(node)) {
      if (SKIP_KEYS.has(key)) continue;
      const child = node[key];
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child.type === "string") visit(child);
    }
  };
  visit(program);
  for (const [name, count] of seen) if (count > 1 || !bindings.get(name)) bindings.delete(name);
  return bindings;
}

// An identifier's same-file const value, followed through further identifiers.
function resolve(node, bindings, seen = new Set()) {
  while (node?.type === "Identifier" && bindings.has(node.name) && !seen.has(node.name)) {
    seen.add(node.name);
    node = bindings.get(node.name);
  }
  return node;
}

// The className property of an object literal ({ className: "…" }), if any.
const classNameProperty = (object) => object?.type === "ObjectExpression"
  ? object.properties.find((item) => item.type === "Property" && (item.key.name ?? item.key.value) === "className") ?? null
  : null;

// String pieces inside a className expression: literals, template parts, concatenation, cn() arguments, ternary
// branches, object keys, and same-file consts they name. Comparison operands (x === "primary"), a ternary's test and
// a member lookup (SIZES[size]) are not read.
const COMPARISONS = new Set(["===", "!==", "==", "!="]);
function classStrings(node, bindings = new Map(), out = [], seen = new Set()) {
  if (!node || typeof node !== "object") return out;
  if (node.type === "Identifier") {
    if (!bindings.has(node.name) || seen.has(node.name)) return out;
    seen.add(node.name);
    return classStrings(bindings.get(node.name), bindings, out, seen);
  }
  if (node.type === "Literal" && typeof node.value === "string") out.push({ node, value: node.value });
  else if (node.type === "TemplateElement") out.push({ node, value: node.value.raw });
  else if (node.type === "BinaryExpression" && COMPARISONS.has(node.operator)) return out;
  else if (node.type === "MemberExpression") return out;
  else if (node.type === "CallExpression") {
    node.arguments.forEach((item) => classStrings(item, bindings, out, seen));
    return out;
  } else if (node.type === "Property") {
    if (node.key.type !== "Identifier" || node.computed) classStrings(node.key, bindings, out, seen);
    classStrings(node.value, bindings, out, seen);
    return out;
  } else if (node.type === "ConditionalExpression") {
    classStrings(node.consequent, bindings, out, seen);
    classStrings(node.alternate, bindings, out, seen);
    return out;
  } else if (node.type === "JSXElement" || node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression") return out;
  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    const child = node[key];
    if (Array.isArray(child)) child.forEach((item) => classStrings(item, bindings, out, seen));
    else if (child && typeof child.type === "string") classStrings(child, bindings, out, seen);
  }
  return out;
}

// The className an element gets: its className attribute, or a spread object literal's className
// (<Button {...{ className: "…" }}>, or a spread of a same-file const object).
function classNameValue(opening, bindings = new Map()) {
  for (const attr of [...opening.attributes].reverse()) {
    if (attr.type === "JSXAttribute" && attr.name.name === "className") return attr.value ?? null;
    if (attr.type === "JSXSpreadAttribute") {
      const property = classNameProperty(resolve(attr.argument, bindings));
      if (property) return property.value;
    }
  }
  return null;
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
      const rule = deniedRule(token, isIcon);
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
    let bindings = new Map();
    return {
      Program(node) { bindings = constBindings(node); },
      JSXOpeningElement(node) {
        const name = node.name.name;
        if (!BUTTON_COMPONENTS.has(name)) return;
        const value = classNameValue(node, bindings);
        if (value) reportDenied(context, classStrings(value, bindings), name === "IconButton", `<${name}>`);
      },
      CallExpression(node) {
        if (!BUTTON_FUNCTIONS.has(node.callee.name)) return;
        // buttonClassName({ className }) or buttonClassName(OPTIONS) with a same-file const object.
        const property = classNameProperty(resolve(node.arguments[0], bindings));
        if (property) reportDenied(context, classStrings(property.value, bindings), node.callee.name === "iconButtonClassName", `${node.callee.name}()`);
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

// The icon in a plain wrapper that holds nothing else (<span><PlusIcon /></span>), if any.
const INTERACTIVE = /^(a|button|input|select|textarea|label|summary|details)$/;
function wrappedIcon(element) {
  const name = element.openingElement.name.name ?? "";
  if (!/^[a-z]/.test(name) || INTERACTIVE.test(name)) return null;
  const content = element.children.filter((child) => !(child.type === "JSXText" && !/\S/.test(child.value)));
  const [only] = content;
  return content.length === 1 && only.type === "JSXElement" && isIconElement(only.openingElement) ? only : null;
}

const buttonIconSize = {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "A button's size sets the size of its icon." },
    messages: {
      sized: `"{{className}}" sizes an icon inside a button: the button's size prop sets it (text buttons xs 14px, sm and md 16px, lg 18px; icon buttons 18px). Drop the class. See ${CONVENTIONS}.`,
      wrapped: `"{{className}}" sizes an icon wrapped in <{{wrapper}}> inside a button: put the icon directly in the button, where its size prop sets it (text buttons xs 14px, sm and md 16px, lg 18px; icon buttons 18px), and drop the class. See ${CONVENTIONS}.`,
    },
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
    let bindings = new Map();
    const check = (icon, wrapper) => {
      const value = classNameValue(icon.openingElement, bindings);
      if (!value) return;
      for (const { node: stringNode, value: text } of classStrings(value, bindings)) {
        for (const token of text.split(/\s+/).filter(Boolean)) {
          if (ICON_SIZING.test(utilityOf(token))) context.report({ node: stringNode, messageId: wrapper ? "wrapped" : "sized", data: { className: token, wrapper } });
        }
      }
    };
    return {
      Program(node) { bindings = constBindings(node); },
      VariableDeclarator(node) {
        if (node.id.type === "Identifier" && buttonCall(node.init)) buttonNames.add(node.id.name);
      },
      JSXElement(node) {
        const opening = node.openingElement;
        const isButton = BUTTON_COMPONENTS.has(opening.name.name) || usesButtonClasses(classNameValue(opening, bindings));
        if (!isButton) return;
        // Children rendered by .map() are not followed.
        for (const child of directChildren(node)) {
          if (isIconElement(child.openingElement)) check(child, null);
          else {
            const icon = wrappedIcon(child);
            if (icon) check(icon, child.openingElement.name.name);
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

// Scrolling boxes: overflow-auto and overflow-scroll make the browser draw its own scrollbar. App code scrolls with
// ScrollPanel, ScrollArea or ScrollTextarea (src/components/ui), which draw Keepall's thin overlay track. Every class
// string in the file is read, so style maps and exported consts are checked where they are written. Allowed without a
// comment: a box inside a Menu or ContextMenu popup (ScrollArea's focusable viewport would sit between role="menu" and
// its items) and a box whose scrollbar is hidden (ui-scrollbar-hidden). Anything else takes
// `oxlint-disable-next-line keepall/scroll-container -- <why>`.
const SCROLL_UTILITY = /^overflow-([xy]-)?(auto|scroll)$/;
const MENU_POPUPS = new Set(["Menu.Popup", "ContextMenu.Popup"]);
const jsxName = (name) => name.type === "JSXMemberExpression" ? `${jsxName(name.object)}.${name.property.name}` : name.name;
function insideMenuPopup(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (current.type === "JSXElement" && MENU_POPUPS.has(jsxName(current.openingElement.name))) return true;
  }
  return false;
}
function insideModuleSource(node) {
  const parent = node.parent;
  return Boolean(parent && /^(Import|Export(Named|All))Declaration$|^ImportExpression$/.test(parent.type) && parent.source === node);
}

const scrollContainer = {
  meta: {
    type: "problem",
    schema: [],
    docs: { description: "Scrolling boxes use ScrollPanel, ScrollArea or ScrollTextarea, not a native overflow scroller." },
    messages: {
      native: `"{{className}}" makes a native scroller, and the browser draws its own scrollbar. Scroll with ScrollArea (@/components/ui/scroll-area), ScrollPanel (@/components/ui/scroll-panel) when code needs the viewport element, or ScrollTextarea (@/components/ui/scroll-textarea) for a textarea. A native scroller is only for a box inside a Menu or ContextMenu popup. See "Scrolling panels" in ${CONVENTIONS}.`,
    },
  },
  create(context) {
    const check = (node, value) => {
      const tokens = value.split(/\s+/).filter(Boolean);
      const found = tokens.filter((token) => SCROLL_UTILITY.test(utilityOf(token)));
      if (!found.length || tokens.includes("ui-scrollbar-hidden") || insideModuleSource(node) || insideMenuPopup(node)) return;
      for (const className of found) context.report({ node, messageId: "native", data: { className } });
    };
    return {
      Literal(node) { if (typeof node.value === "string") check(node, node.value); },
      TemplateElement(node) { check(node, node.value.raw); },
    };
  },
};

const plugin = {
  meta: { name: "keepall" },
  rules: {
    "scroll-container": scrollContainer,
    "button-text-element": buttonTextElement,
    "button-class": buttonClass,
    "button-icon-size": buttonIconSize,
    "text-attribute": textAttribute,
  },
};

export default plugin;
