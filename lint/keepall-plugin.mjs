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

// Text buttons: the size (sm, md, lg) sets height, padding, gap, type and icon (components.css .ui-button),
// so a className may only place the button.
const SIZING = "(^|\\s)(button-px|px|ps|pe|gap|h|min-h|size|font)-|(^|\\s)text-(xs|sm|base)(\\s|$)";
const buttonPadding = selectorRule("Text buttons take their height, padding, gap and type from the size prop.", [
  {
    selector: `CallExpression[callee.name='buttonClassName'] Property[key.name='className'] :matches(Literal[value=/${SIZING}/], TemplateElement[value.raw=/${SIZING}/])`,
    message: "A text button's size (sm, md or lg) sets its height, padding, gap and type; pass only placement classes. See Button in src/components/ui/button.tsx.",
  },
  {
    selector: `JSXOpeningElement[name.name='Button'] JSXAttribute[name.name='className'] :matches(Literal[value=/${SIZING}/], TemplateElement[value.raw=/${SIZING}/])`,
    message: "A Button's size (sm, md or lg) sets its height, padding, gap and type; pass only placement classes.",
  },
]);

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
    "button-padding": buttonPadding,
    "text-attribute": textAttribute,
  },
};

export default plugin;
