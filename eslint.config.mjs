import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import sonarjs from "eslint-plugin-sonarjs";
import { plugin as shadcn } from "@shadcn/lint";
import { globSync, readFileSync } from "node:fs";

// Design-system gate. Theme and component discovery come from components.json
// (src/app/globals.css, @/components/ui).
const TOKENS = "src/app/styles/tokens.css";
const CONVENTIONS = "docs/interface-conventions.md";
// Button and IconButton take their size and shape from props; callers may only place them.
// Button keeps px-* because size="toolbar" leaves horizontal padding to the caller.
const SIZE_DENY = ["shape", "w-*", "h-*", "size-*", "min-w-*", "min-h-*", "max-w-*", "max-h-*"];
const PADDING_DENY = ["p", "py", "pt", "pr", "pb", "pl", "ps", "pe", "gap", "gap-x", "gap-y", "space-x", "space-y"];
// Keepall's own classes, declared as plain selectors in src/**/*.css. Tailwind cannot
// see them, so no-unknown-classes allows exactly these names and still flags the rest.
const CSS_CLASSES = [...new Set(
  globSync("src/**/*.css", { exclude: (path) => path.includes("prototypes") })
    .flatMap((file) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").match(/\.-?[_a-zA-Z][\w-]*/g) ?? [])
    .map((selector) => selector.slice(1)),
)].sort();
// Classes with no CSS that tests, scripts or the extension select by name.
const HOOK_CLASSES = ["bookmark-import-option", "item-type-icon", "kd-palette-result", "library-review-content", "row-action-popup", "video-viewer-canvas"];
// Runtime geometry that JavaScript computes (virtualizers, media sizing, motion variables).
const COMPUTED_STYLE_PROPERTIES = ["--*", "transform", "width", "height", "aspectRatio", "gridTemplateColumns"];

const BUTTON_MESSAGE = `<{{component}}> owns its size and shape: "{{className}}" is not allowed. Use the size prop ({{sizes|see button.tsx}}) and variant prop ({{variants|see button.tsx}}); place it with margin here or gap on the parent. See ${CONVENTIONS}.`;

// A buttonClassName() element (md, lg or toolbar) that mixes an icon with bare text: CSS can't see a text node, so the
// icon-side padding rule (.ui-button in components.css) can't tell which side the icon is on.
const BUTTON_TEXT_ELEMENT = {
  meta: { type: "problem", schema: [], messages: { wrap: "Wrap this button's text in a <span> so the icon-side padding rule can see which side the icon is on (Button does this itself)." } },
  create(context) {
    const usesButtonClassName = (opening) => opening.attributes.some((attr) => attr.type === "JSXAttribute" && attr.name.name === "className"
      && attr.value?.type === "JSXExpressionContainer" && attr.value.expression.type === "CallExpression" && attr.value.expression.callee.name === "buttonClassName"
      // size "none" buttons set their own padding by hand, so the rule doesn't apply to them.
      && !attr.value.expression.arguments[0]?.properties?.some((prop) => prop.key?.name === "size" && prop.value?.value === "none"));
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

// Text buttons: the side with an icon gets 3/4 of --button-px (components.css .ui-button).
const BUTTON_PADDING_SYNTAX = [
  {
    selector: "CallExpression[callee.name='buttonClassName']:not(:has(Property[key.name='size'] Literal[value='none'])) Property[key.name='className'] :matches(Literal[value=/(^|\\s)(px|ps|pe)-/], TemplateElement[value.raw=/(^|\\s)(px|ps|pe)-/])",
    message: "Set a text button's side padding with button-px-* (default 4), not px-/ps-/pe-, so the side with an icon gets its smaller padding. See Button in src/components/ui/button.tsx.",
  },
  {
    selector: "JSXOpeningElement[name.name='Button']:not(:has(JSXAttribute[name.name='size'][value.value='none'])) JSXAttribute[name.name='className'] :matches(Literal[value=/(^|\\s)(px|ps|pe)-/], TemplateElement[value.raw=/(^|\\s)(px|ps|pe)-/])",
    message: "Set a Button's side padding with button-px-* (default 4), not px-/ps-/pe-, so the side with an icon gets its smaller padding.",
  },
];

// Right-to-left layouts: a physical side (left/right) stays put when <html dir="rtl"> mirrors the page.
// Flags physical Tailwind classes in string literals and suggests the logical class. Deliberate ones (media
// controls, centring, measured geometry) carry an eslint-disable comment that says why.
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
const NO_PHYSICAL_DIRECTION = {
  meta: { type: "problem", schema: [], messages: {
    logical: "\"{{className}}\" is a physical side and will not mirror in right-to-left languages. Use \"{{logical}}\". If it must stay physical (media controls, centring, measured geometry), add an eslint-disable comment that says why. See \"Right-to-left layouts\" in docs/interface-conventions.md.",
    partner: "\"{{className}}\" moves along the physical x axis and will not mirror in right-to-left languages. Add {{partner}}, or an eslint-disable comment that says why it must not mirror. See \"Right-to-left layouts\" in docs/interface-conventions.md.",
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

// Files whose interface text lives in src/i18n/messages. Add a file once its strings move there;
// from then on, text written straight into its JSX is an error. See docs/interface-conventions.md.
const TRANSLATED_FILES = [
  "src/app/about/**",
  "src/app/agent-changes-review.tsx",
  "src/app/ar/**",
  "src/app/article-content.tsx",
  "src/app/article-reader.tsx",
  "src/app/backup-panel.tsx",
  "src/app/backup-status-notice.tsx",
  "src/app/blog/*.tsx",
  "src/app/blog/*/page.tsx",
  "src/app/bookmarks-import.tsx",
  "src/app/bulk-file-import.tsx",
  "src/app/capture-file-list.tsx",
  "src/app/capture-host.tsx",
  "src/app/capture-image-layout.tsx",
  "src/app/capture-import-progress.tsx",
  "src/app/capture-link-conflict-dialog.tsx",
  "src/app/capture-org-browser.tsx",
  "src/app/capture-org-panel.tsx",
  "src/app/capture-type-menu.tsx",
  "src/app/changelog/changelog-page.tsx",
  "src/app/changelog/page.tsx",
  "src/app/collection-delete-options.tsx",
  "src/app/connect/connect-agent.tsx",
  "src/app/contact/contact-form.tsx",
  "src/app/contact/contact-page.tsx",
  "src/app/contact/page.tsx",
  "src/app/context-pack-dialog.tsx",
  "src/app/document-content.tsx",
  "src/app/document-edit-dialog.tsx",
  "src/app/document-icon.tsx",
  "src/app/document-item-page.tsx",
  "src/app/document-loading-content.tsx",
  "src/app/es/**",
  "src/app/extension-bridge/extension-bridge.tsx",
  "src/app/extension-privacy/content.ts",
  "src/app/extension-privacy/extension-privacy-page.tsx",
  "src/app/extension-privacy/page.tsx",
  "src/app/focused-image-viewer.tsx",
  "src/app/fr/**",
  "src/app/help/[slug]/page.tsx",
  "src/app/help/guide-page.tsx",
  "src/app/help/guide-visual.tsx",
  "src/app/help/help-index-page.tsx",
  "src/app/help/help-shell.tsx",
  "src/app/help/page.tsx",
  "src/app/image-actions-menu.tsx",
  "src/app/image-folder-import.tsx",
  "src/app/image-item-page.tsx",
  "src/app/image-tool-results.tsx",
  "src/app/image-tools-panel.tsx",
  "src/app/item-context-menu.tsx",
  "src/app/item-edit-dialog.tsx",
  "src/app/item-library-details.tsx",
  "src/app/item-organizer-drawer.tsx",
  "src/app/item-page-content.tsx",
  "src/app/item-page-header.tsx",
  "src/app/item-route-viewer.tsx",
  "src/app/item-tag-chips.tsx",
  "src/app/item-type-icon.tsx",
  "src/app/jump-palette.tsx",
  "src/app/language-setting.tsx",
  "src/app/library-bulk-bar.tsx",
  "src/app/library-card-content.tsx",
  "src/app/library-card-details.tsx",
  "src/app/library-collections.tsx",
  "src/app/library-document-card.tsx",
  "src/app/library-empty-state.tsx",
  "src/app/library-inspect.tsx",
  "src/app/library-item-media.tsx",
  "src/app/library-item.tsx",
  "src/app/library-list-content.tsx",
  "src/app/library-loading-content.tsx",
  "src/app/library-main-grid.tsx",
  "src/app/library-masonry.tsx",
  "src/app/library-organization-card.tsx",
  "src/app/library-organization-overview.tsx",
  "src/app/library-organization-preview.tsx",
  "src/app/library-quick-preview.tsx",
  "src/app/library-reading-card.tsx",
  "src/app/library-shell.tsx",
  "src/app/library-tags.tsx",
  "src/app/library-top-bar.tsx",
  "src/app/library-trash-actions.tsx",
  "src/app/library-type-filter-menu.tsx",
  "src/app/library-virtual-items.tsx",
  "src/app/library.tsx",
  "src/app/link-item-page.tsx",
  "src/app/link-screenshot-strip.tsx",
  "src/app/link-screenshots-section.tsx",
  "src/app/local-asset-image.tsx",
  "src/app/logo-context-menu.tsx",
  "src/app/marketing-navigation.tsx",
  "src/app/missing-origin-configuration-warning.tsx",
  "src/app/non-canonical-origin-warning.tsx",
  "src/app/note-content.tsx",
  "src/app/note-editor-controls.tsx",
  "src/app/note-editor.tsx",
  "src/app/note-format-control.tsx",
  "src/app/note-item-page.tsx",
  "src/app/offline-banner.tsx",
  "src/app/offline-fallback-content.tsx",
  "src/app/org-name-suggest.tsx",
  "src/app/organizer-drawer.tsx",
  "src/app/pdf-card-thumbnail.tsx",
  "src/app/pdf-page.tsx",
  "src/app/pdf-scroll.tsx",
  "src/app/pdf-viewer-controls.tsx",
  "src/app/pdf-viewer.tsx",
  "src/app/pending-file-preview.tsx",
  "src/app/persistent-storage-status.tsx",
  "src/app/privacy/content.ts",
  "src/app/privacy/page.tsx",
  "src/app/privacy/privacy-page.tsx",
  "src/app/pwa-update-banner.tsx",
  "src/app/review/agent-review-panel.tsx",
  "src/app/review/agent-review.tsx",
  "src/app/search-highlight.tsx",
  "src/app/settings/agents-panel.tsx",
  "src/app/settings/agents-settings.tsx",
  "src/app/settings/backup-folder-controls.tsx",
  "src/app/settings/connect-agent-panel.tsx",
  "src/app/settings/keyboard-shortcuts-settings.tsx",
  "src/app/settings/settings-page-content.tsx",
  "src/app/settings/settings-sections.tsx",
  "src/app/settings/settings-tabs.tsx",
  "src/app/settings/storage-health.tsx",
  "src/app/shell-icons.tsx",
  "src/app/shell-top-menu.tsx",
  "src/app/sidebar-resize-handle.tsx",
  "src/app/theme-control.tsx",
  "src/app/undo-notice.tsx",
  "src/app/unsorted-review.tsx",
  "src/app/vertical-image-gallery.tsx",
  "src/app/video-item-page.tsx",
  "src/app/video-player.tsx",
  "src/app/website-page.tsx",
  "src/components/ui/confirm-dialog.tsx",
  "src/components/ui/modal-dialog.tsx",
  "src/components/ui/segmented-control.tsx",
  "src/components/ui/side-drawer.tsx",
  "src/components/ui/toaster.tsx",
];
const TEXT_ATTRIBUTES = "aria-label|aria-description|alt|placeholder|label|ariaLabel|content|tooltip";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    ignores: ["**/*.test.*", "**/*.spec.*"],
    plugins: { sonarjs },
    // Advisory limits for application code; test setup keeps its existing rules.
    rules: {
      complexity: ["warn", { max: 20, variant: "classic" }],
      "sonarjs/cognitive-complexity": ["warn", 15],
    },
  },
  {
    // Text buttons: the side with an icon gets 3/4 of --button-px (components.css .ui-button).
    files: ["src/**/*.{jsx,tsx}"],
    plugins: { keepall: { rules: { "button-text-element": BUTTON_TEXT_ELEMENT } } },
    rules: {
      "keepall/button-text-element": "error",
      "no-restricted-syntax": ["error", ...BUTTON_PADDING_SYNTAX],
    },
  },
  {
    // Right-to-left layouts: logical Tailwind sides (ms-, ps-, start-, text-start, rounded-s, border-s).
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.*", "**/*.spec.*", "src/i18n/messages/**"],
    plugins: { rtl: { rules: { "no-physical-direction": NO_PHYSICAL_DIRECTION } } },
    rules: { "rtl/no-physical-direction": "error" },
  },
  {
    files: ["src/**/*.{js,jsx,ts,tsx}", ".storybook/**/*.{ts,tsx}"],
    plugins: { shadcn },
    rules: {
      "shadcn/no-raw-colors": ["error", {
        message: `"{{className}}" is a raw color. Use a semantic role from ${TOKENS}: {{suggestions|see the --color-bg-*, --color-text-*, --color-border-* roles}}. If none fits, propose a new role there first.`,
      }],
      "shadcn/no-arbitrary-values": ["error", {
        // Layout geometry (calc/min/viewport sizes, grid tracks, z layers), the inherit
        // keyword for radius, and transition property lists carry no design value.
        allow: ["layout", "rounded-[inherit]", "transition-*"],
        message: `"{{className}}" is an arbitrary value. Use a theme value instead: {{suggestions|see the scales in ${TOKENS}}}. If none fits, add a named token to ${TOKENS} and explain it in ${CONVENTIONS}.`,
      }],
      "shadcn/no-inline-styles": ["error", {
        allow: COMPUTED_STYLE_PROPERTIES,
        message: `Inline style "{{property}}" bypasses the design system. Use utility classes backed by ${TOKENS}, or a class in src/app/styles/ (see ${CONVENTIONS}).`,
      }],
      "shadcn/no-unknown-classes": ["error", {
        allow: [...CSS_CLASSES, ...HOOK_CLASSES],
        message: `"{{className}}" is not a Tailwind utility this theme generates. {{suggestions|Check the spelling, or use a utility backed by ${TOKENS}.}}`,
      }],
      "shadcn/no-restyle": ["warn", {
        allow: ["layout"],
        message: {
          default: `Don't restyle <{{component}}> with "{{className}}". Use a variant ({{variants|none defined}}) as described in ${CONVENTIONS}.`,
        },
        contracts: [
          {
            pattern: "^Button$",
            allow: ["layout", "px"],
            deny: [...SIZE_DENY, ...PADDING_DENY],
            message: { default: BUTTON_MESSAGE },
          },
          {
            pattern: "^IconButton$",
            allow: ["layout"],
            deny: [...SIZE_DENY, ...PADDING_DENY, "px"],
            message: { default: BUTTON_MESSAGE },
          },
          {
            // Scroll containers are sized and framed by their caller (conventions: "Scrolling panels").
            pattern: "^(ScrollArea|ScrollPanel|ScrollTextarea)$",
            allow: ["layout", "spacing", "shape", "ui-field", "scroll-fade"],
          },
        ],
      }],
    },
  },
  {
    files: TRANSLATED_FILES,
    rules: {
      // Decorative separators and the lowercase "keepall" wordmark carry no words to translate.
      "react/jsx-no-literals": ["error", { noStrings: false, allowedStrings: ["·", "/", "+", "keepall"] }],
      "no-restricted-syntax": ["error", ...BUTTON_PADDING_SYNTAX, {
        selector: `JSXAttribute[name.name=/^(${TEXT_ATTRIBUTES})$/] > Literal[value=/[A-Za-z]/]`,
        message: "Interface text goes in src/i18n/messages/en.ts and comes from useTranslations() (src/i18n/use-translations.ts).",
      }],
    },
  },
  {
    // Components style themselves.
    files: ["src/components/ui/**"],
    rules: { "shadcn/no-restyle": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "extension/note-preview.js",
    "extension/drawer-styles.js",
    "coverage/**",
    "**/.wrangler/**",
    "playwright-report/**",
    "test-results/**",
    ".learning/**",
    // Agent worktrees and local QA scripts hold whole checkouts; linting them takes minutes.
    ".claude/**",
    ".qa/**",
    // Local, gitignored UI experiments that never ship.
    "src/app/prototypes/**",
    // Serwist build output (regenerated by `pnpm build`)
    "public/sw.js",
    "public/sw.js.map",
    "public/swe-worker*",
    "public/serwist*",
    "public/pdfjs/**",
    "public/ocr/**",
  ]),
]);

export default eslintConfig;
