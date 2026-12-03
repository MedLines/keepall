import { defineConfig } from "oxlint";
import { withBaseline } from "outtrue";
import { readdirSync, readFileSync } from "node:fs";
import baseline from "./lint/design-system-baseline.json" with { type: "json" };

// Design-system gate. Theme and component discovery come from components.json
// (src/app/globals.css, @/components/ui). Keepall's own rules live in lint/.
const TOKENS = "src/app/styles/tokens.css";
const CONVENTIONS = "docs/interface-conventions.md";
// Button and IconButton take their size and shape from props; callers may only place them.
const SIZE_DENY = ["shape", "w-*", "h-*", "size-*", "min-w-*", "min-h-*", "max-w-*", "max-h-*"];
const PADDING_DENY = ["p", "py", "pt", "pr", "pb", "pl", "ps", "pe", "gap", "gap-x", "gap-y", "space-x", "space-y"];
// Keepall's own classes, declared as plain selectors in src/**/*.css. Tailwind cannot
// see them, so no-unknown-classes allows exactly these names and still flags the rest.
const CSS_CLASSES = [...new Set(
  readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css") && !file.includes("prototypes"))
    .flatMap((file) => readFileSync(`src/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").match(/\.-?[_a-zA-Z][\w-]*/g) ?? [])
    .map((selector) => selector.slice(1)),
)].sort();
// Classes with no CSS that tests, scripts or the extension select by name.
const HOOK_CLASSES = ["bookmark-import-option", "item-type-icon", "kd-palette-result", "library-review-content", "row-action-popup", "video-viewer-canvas"];
// Runtime geometry that JavaScript computes (virtualizers, media sizing, motion variables).
const COMPUTED_STYLE_PROPERTIES = ["--*", "transform", "width", "height", "aspectRatio", "gridTemplateColumns"];

const BUTTON_MESSAGE = `<{{component}}> owns its size and shape: "{{className}}" is not allowed. Use the size prop ({{sizes|see button.tsx}}) and variant prop ({{variants|see button.tsx}}); place it with margin here or gap on the parent. See ${CONVENTIONS}.`;

// Files whose interface text lives in src/i18n/messages. Add a file once its strings move there;
// from then on, text written straight into its JSX is an error. See docs/interface-conventions.md.
const TRANSLATED_FILES = [
  "src/app/\\(app\\)/about/**",
  "src/app/agent-changes-review.tsx",
  "src/app/\\(app\\)/ar/**",
  "src/app/\\(design\\)/**",
  "src/app/article-content.tsx",
  "src/app/article-reader.tsx",
  "src/app/backup-panel.tsx",
  "src/app/backup-status-notice.tsx",
  "src/app/\\(app\\)/blog/*.tsx",
  "src/app/\\(app\\)/blog/*/page.tsx",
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
  "src/app/\\(app\\)/changelog/changelog-page.tsx",
  "src/app/\\(app\\)/changelog/page.tsx",
  "src/app/collection-delete-options.tsx",
  "src/app/\\(app\\)/connect/connect-agent.tsx",
  "src/app/\\(app\\)/contact/contact-form.tsx",
  "src/app/\\(app\\)/contact/contact-page.tsx",
  "src/app/\\(app\\)/contact/page.tsx",
  "src/app/context-pack-dialog.tsx",
  "src/app/document-content.tsx",
  "src/app/document-edit-dialog.tsx",
  "src/app/document-item-page.tsx",
  "src/app/document-loading-content.tsx",
  "src/app/\\(app\\)/es/**",
  "src/app/extension-bridge/extension-bridge.tsx",
  "src/app/\\(app\\)/extension-privacy/content.ts",
  "src/app/\\(app\\)/extension-privacy/extension-privacy-page.tsx",
  "src/app/\\(app\\)/extension-privacy/page.tsx",
  "src/app/focused-image-viewer.tsx",
  "src/app/\\(app\\)/fr/**",
  "src/app/\\(app\\)/help/\\[slug\\]/page.tsx",
  "src/app/\\(app\\)/help/guide-page.tsx",
  "src/app/\\(app\\)/help/guide-visual.tsx",
  "src/app/\\(app\\)/help/help-index-page.tsx",
  "src/app/\\(app\\)/help/help-shell.tsx",
  "src/app/\\(app\\)/help/page.tsx",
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
  "src/app/note-diff-view.tsx",
  "src/app/note-editor-controls.tsx",
  "src/app/note-editor.tsx",
  "src/app/note-item-page.tsx",
  "src/app/offline-banner.tsx",
  "src/app/offline-fallback-content.tsx",
  "src/app/pdf-card-thumbnail.tsx",
  "src/app/pdf-page.tsx",
  "src/app/pdf-scroll.tsx",
  "src/app/pdf-viewer-controls.tsx",
  "src/app/pdf-viewer.tsx",
  "src/app/pending-file-preview.tsx",
  "src/app/persistent-storage-status.tsx",
  "src/app/\\(app\\)/privacy/content.ts",
  "src/app/\\(app\\)/privacy/page.tsx",
  "src/app/\\(app\\)/privacy/privacy-page.tsx",
  "src/app/pwa-update-banner.tsx",
  "src/app/\\(app\\)/review/agent-review-panel.tsx",
  "src/app/\\(app\\)/review/agent-review.tsx",
  "src/app/search-highlight.tsx",
  "src/app/\\(app\\)/settings/agents-panel.tsx",
  "src/app/\\(app\\)/settings/agents-settings.tsx",
  "src/app/\\(app\\)/settings/backup-folder-controls.tsx",
  "src/app/\\(app\\)/settings/connect-agent-panel.tsx",
  "src/app/\\(app\\)/settings/keyboard-shortcuts-settings.tsx",
  "src/app/\\(app\\)/settings/settings-page-content.tsx",
  "src/app/\\(app\\)/settings/settings-sections.tsx",
  "src/app/\\(app\\)/settings/settings-tabs.tsx",
  "src/app/\\(app\\)/settings/storage-health.tsx",
  "src/app/sidebar-resize-handle.tsx",
  "src/app/theme-control.tsx",
  "src/app/undo-notice.tsx",
  "src/app/unsorted-review.tsx",
  "src/app/vertical-image-gallery.tsx",
  "src/app/video-item-page.tsx",
  "src/app/video-player.tsx",
  "src/app/website-page.tsx",
  "src/components/ui/composed/confirm-dialog.tsx",
  "src/components/ui/composed/modal-dialog.tsx",
  "src/components/ui/composed/note-format-control.tsx",
  "src/components/ui/composed/organizer-drawer.tsx",
  "src/components/ui/composed/shell-top-menu.tsx",
  "src/components/ui/composed/side-drawer.tsx",
  "src/components/ui/primitives/document-icon.tsx",
  "src/components/ui/primitives/icons.tsx",
  "src/components/ui/primitives/segmented-control.tsx",
  "src/components/ui/primitives/toaster.tsx",
];

const SOURCE = ["src/**/*.{js,jsx,ts,tsx}"];
const TESTS = ["**/*.test.*", "**/*.spec.*"];

// withBaseline gives each design-system/* rule its per-file allowance from the baseline. Rewrite it with
// `pnpm lint:baseline` whenever a change fixes or adds violations: a file under its count fails too.
export default defineConfig(withBaseline({
  plugins: ["react", "nextjs", "typescript", "jsx-a11y", "import"],
  // Only the rules listed here run; Oxlint's default category is off so the gate stays exactly this list.
  categories: { correctness: "off" },
  jsPlugins: [
    { name: "keepall", specifier: "./lint/keepall-plugin.mjs" },
    { name: "rtl", specifier: "./lint/rtl-plugin.mjs" },
    { name: "shadcn", specifier: "@shadcn/lint" },
    { name: "sonarjs", specifier: "eslint-plugin-sonarjs" },
    { name: "design-system", specifier: "outtrue" },
  ],
  settings: {
    "design-system": {
      // The design system's two levels (src/components/ui/INDEX.md): primitives, and the composed parts built from them.
      primitives: ["src/components/ui/primitives", "src/components/ui/composed"],
      functions: ["cn", "buttonClassName", "iconButtonClassName", "menuItemClassName", "fieldClassName"],
    },
  },
  options: { reportUnusedDisableDirectives: "warn" },
  rules: {
    // Next.js core web vitals, React, React Compiler and accessibility (the rules eslint-config-next turned on).
    "react/display-name": "error",
    "react/jsx-key": "error",
    "react/jsx-no-comment-textnodes": "error",
    "react/jsx-no-duplicate-props": "error",
    "react/jsx-no-undef": "error",
    "react/no-children-prop": "error",
    "react/no-danger-with-children": "error",
    "react/no-direct-mutation-state": "error",
    "react/no-find-dom-node": "error",
    "react/no-is-mounted": "error",
    "react/no-render-return-value": "error",
    "react/no-string-refs": "error",
    "react/no-unescaped-entities": "error",
    "react/require-render-return": "error",
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "warn",
    "react/static-components": "error",
    "react/use-memo": "error",
    "react/preserve-manual-memoization": "error",
    "react/incompatible-library": "warn",
    "react/immutability": "error",
    "react/globals": "error",
    "react/refs": "error",
    "react/set-state-in-effect": "error",
    "react/error-boundaries": "error",
    "react/purity": "error",
    "react/set-state-in-render": "error",
    "react/unsupported-syntax": "warn",
    "nextjs/google-font-display": "warn",
    "nextjs/google-font-preconnect": "warn",
    "nextjs/next-script-for-ga": "warn",
    "nextjs/no-async-client-component": "warn",
    "nextjs/no-before-interactive-script-outside-document": "warn",
    "nextjs/no-css-tags": "warn",
    "nextjs/no-head-element": "warn",
    "nextjs/no-html-link-for-pages": "error",
    "nextjs/no-img-element": "warn",
    "nextjs/no-page-custom-font": "warn",
    "nextjs/no-styled-jsx-in-document": "warn",
    "nextjs/no-sync-scripts": "error",
    "nextjs/no-title-in-document-head": "warn",
    "nextjs/no-typos": "warn",
    "nextjs/no-unwanted-polyfillio": "warn",
    "nextjs/inline-script-id": "error",
    "nextjs/no-assign-module-variable": "error",
    "nextjs/no-document-import-in-page": "error",
    "nextjs/no-duplicate-head": "error",
    "nextjs/no-head-import-in-document": "error",
    "nextjs/no-script-component-in-head": "error",
    "import/no-anonymous-default-export": "warn",
    "jsx-a11y/alt-text": ["warn", { elements: ["img"], img: ["Image"] }],
    "jsx-a11y/aria-props": "warn",
    "jsx-a11y/aria-proptypes": "warn",
    "jsx-a11y/aria-unsupported-elements": "warn",
    "jsx-a11y/role-has-required-aria-props": "warn",
    "jsx-a11y/role-supports-aria-props": "warn",
    // TypeScript recommended (the rules eslint-config-next/typescript turned on).
    "typescript/ban-ts-comment": "error",
    "typescript/no-duplicate-enum-values": "error",
    "typescript/no-empty-object-type": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-extra-non-null-assertion": "error",
    "typescript/no-misused-new": "error",
    "typescript/no-namespace": "error",
    "typescript/no-non-null-asserted-optional-chain": "error",
    "typescript/no-require-imports": "error",
    "typescript/no-this-alias": "error",
    "typescript/no-unnecessary-type-constraint": "error",
    "typescript/no-unsafe-declaration-merging": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/no-wrapper-object-types": "error",
    "typescript/prefer-as-const": "error",
    "typescript/prefer-namespace-keyword": "error",
    "typescript/triple-slash-reference": "error",
    "no-array-constructor": "error",
    "no-unused-expressions": ["warn", { allowShortCircuit: false, allowTaggedTemplates: false, allowTernary: false }],
    "no-unused-vars": "warn",
    // outtrue's recommended set (design-system/*), see "Design-system gate" in docs/interface-conventions.md.
    // Existing violations are recorded in lint/design-system-baseline.json; withBaseline below applies it.
    "design-system/classname-passthrough": "error",
    "design-system/closed-variants": "error",
    // The parts each Base UI wrapper needs to render at all (src/components/ui/primitives/<part>.tsx): popups need their
    // Portal, and floating ones their Positioner. Titles, backdrops and arrows stay optional.
    "design-system/complete-composition": ["error", {
      parts: {
        "Dialog.Root": ["Dialog.Portal", "Dialog.Popup"],
        "Drawer.Root": ["Drawer.Portal", "Drawer.Popup"],
        "Menu.Root": ["Menu.Portal", "Menu.Positioner", "Menu.Popup"],
        "Menu.SubmenuRoot": ["Menu.SubmenuTrigger", "Menu.Portal", "Menu.Positioner", "Menu.Popup"],
        "ContextMenu.Root": ["ContextMenu.Trigger", "ContextMenu.Portal", "ContextMenu.Positioner", "ContextMenu.Popup"],
        "Select.Root": ["Select.Trigger", "Select.Portal", "Select.Positioner", "Select.Popup"],
        "Tabs.Root": ["Tabs.List", "Tabs.Tab"],
        "TooltipPrimitive.Root": ["TooltipPrimitive.Trigger", "TooltipPrimitive.Portal", "TooltipPrimitive.Positioner", "TooltipPrimitive.Popup"],
      },
    }],
    "design-system/icon-button-label": "error",
    // Each src/components/ui file needs an entry in its INDEX.md, and every entry must point at a file that exists.
    "design-system/index-in-sync": ["error", { index: "src/components/ui/INDEX.md" }],
    "design-system/known-tokens": "error",
    // Off: shadcn/no-restyle reports the same restyling with Keepall's contracts (scroll containers take
    // spacing, shape and ui-field; src/components/ui styles itself), and this rule's messages contradict them.
    "design-system/layout-only-classname": "off",
    "design-system/no-duplicate-primitives": "error",
    "design-system/no-important": "error",
    "design-system/no-raw-values": "error",
    "design-system/no-reach-in-selectors": "error",
    "design-system/no-rebuilt-primitives": "error",
    // Off: a style preference (template literals vs cn()) with many hits and little design value.
    "design-system/no-template-classname": "off",
    // Lowest first: a composed part imports primitives, a primitive never imports a composed part, the app imports both.
    "design-system/one-way-imports": ["error", { layers: ["src/components/ui/primitives", "src/components/ui/composed", "src/components", "src/app"] }],
    // zIndex off: overlay z layers (z-[70], z-[80], z-[90]) are arbitrary values on purpose and
    // shadcn/no-arbitrary-values allows them; moving them to bare steps is a separate change.
    "design-system/prefer-shorthand": ["error", { zIndex: false }],
    "design-system/primitive-naming": "error",
    // Base UI only inside primitives/: the composed parts get no pass.
    "design-system/wrapped-libraries": ["error", { primitives: ["src/components/ui/primitives"] }],
  },
  overrides: [
    {
      // The website pages (About and its demos, Contact) are drawn by the landing styles (ka-/kd- classes),
      // not the app's Button, so the design system's rebuilt-primitive check doesn't apply to them.
      files: ["src/app/\\(app\\)/about/**", "src/app/\\(app\\)/contact/**"],
      rules: { "design-system/no-rebuilt-primitives": "off" },
    },
    {
      files: ["**/*.{ts,tsx,mts,cts}"],
      rules: {
        "no-var": "error",
        "prefer-const": ["error", { destructuring: "any", ignoreReadBeforeAssign: false }],
        "prefer-rest-params": "error",
        "prefer-spread": "error",
      },
    },
    {
      // Advisory limits for application code; tests keep their existing rules.
      files: SOURCE,
      excludeFiles: TESTS,
      rules: {
        complexity: ["warn", { max: 20, variant: "classic" }],
        "sonarjs/cognitive-complexity": ["warn", 15],
      },
    },
    {
      // Buttons: the size sets height, padding, gap, type and icon, the variant sets colour (components.css
      // .ui-button, .ui-icon-button). Callers only place them.
      files: ["src/**/*.{ts,jsx,tsx}"],
      rules: {
        "keepall/button-text-element": "error",
        "keepall/button-class": "error",
        "keepall/button-icon-size": "error",
      },
    },
    {
      // Scrolling boxes: ScrollPanel, ScrollArea or ScrollTextarea, never a native overflow scroller (conventions:
      // "Scrolling panels"). The scroll parts themselves live in src/components/ui/primitives.
      files: ["src/**/*.{ts,tsx}"],
      excludeFiles: [...TESTS, "src/components/ui/primitives/**", "src/app/prototypes/**"],
      rules: { "keepall/scroll-container": "error" },
    },
    {
      // Right-to-left layouts: logical Tailwind sides (ms-, ps-, start-, text-start, rounded-s, border-s).
      files: ["src/**/*.{ts,tsx}"],
      excludeFiles: [...TESTS, "src/i18n/messages/**"],
      rules: { "rtl/no-physical-direction": "error" },
    },
    {
      files: [...SOURCE, ".storybook/**/*.{ts,tsx}"],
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
              // Text buttons may take a width (w-full, min-w-0 for a truncating label); the size sets the height.
              // ui-selected is the chosen state of a picker chip or toggle, not a restyle.
              pattern: "^Button$",
              allow: ["layout", "ui-selected"],
              deny: [...SIZE_DENY.filter((name) => !/^(min-|max-)?w-/.test(name)), ...PADDING_DENY, "px"],
              message: { default: BUTTON_MESSAGE },
            },
            {
              pattern: "^IconButton$",
              allow: ["layout", "ui-selected"],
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
        "keepall/text-attribute": "error",
      },
    },
    {
      // Components style themselves.
      files: ["src/components/ui/**"],
      rules: { "shadcn/no-restyle": "off" },
    },
  ],
  ignorePatterns: [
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
    // Agent worktrees and local QA scripts hold whole checkouts.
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
  ],
}, baseline));
