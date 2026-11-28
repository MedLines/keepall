# Design tokens and controls

Styles live in `src/app/styles/`, imported in order by `globals.css`: `tokens.css`, `components.css`, `library.css`, `library-content.css`, `overlays.css`, `transitions.css`. Order matters; add new rules to the file that owns the surface.

Components use semantic roles (`--color-bg-*`, `--color-text-*`, `--color-border-*`, `--color-action-*`, `--color-item-*`), never the `--neutral-*` primitives. The primitives are ordered from light to dark. Put any new literal color in `tokens.css` as a named role before using it. Tailwind's default palette is closed (`--color-*: initial`), so a palette class such as `bg-sky-50` generates nothing. Values that look the same in both themes but mean something specific still get a role: PDF paper is `bg-paper` / `text-on-paper`, public-page toasts use the `*-toast` roles, and scrollbar thumbs and the sidebar resize rule use the `bg-scrollbar-thumb*` and `bg-sidebar-rule*` overlay roles.

Themes: every colour role's value lives in a `--theme-*` variable on `:root` in `tokens.css`, and shadow colours in `--theme-shadow-*`, one per layer; utilities read those. A theme is one `:root[data-theme="<name>"]` block that sets `color-scheme` and overrides every `--theme-*` role. Its name goes in `THEMES` in `src/app/theme-preference.ts`, which the Storybook toolbar also reads, and in a Figma Theme mode with the same name. The default `light` and `dark` themes come from the `light-dark()` pairs, so scopes that force `color-scheme` (PDF pages, the public pages) keep working. A local `--color-*` override, as on the public pages and folder cards, tints only hand-written CSS that reads `var(--color-*)`; don't use one to theme utilities.

Type sizes come from the theme: `text-2xs` (10px), `text-meta` (11px), `text-xs` (12px), `text-compact` (13px), `text-sm` (14px), `text-md` (15px), `text-base` (16px), `text-heading` (22px), `text-display` (28px). CSS uses the matching `var(--text-*)`. Long-form reading content (articles, Markdown notes) keeps its own relative scale.

Motion uses the `uiMotion` tiers (`--motion-fast|moderate|slow-enter|exit`) plus `--motion-quick` (150ms press and quick fades), `--motion-glide` (180ms indicators and reveals), `--motion-flourish` (260ms logo, folder art and settings transitions) and `--delay-placeholder` (150ms). Use `--ease-standard` / `ease-standard` for the shared cubic-bezier(0.2, 0, 0, 1).

Disabled controls use `--opacity-disabled` (0.6). Focus rings are `--focus-ring-width` with `--focus-offset` outside the element or `--focus-offset-inset` inside fields.

Radius tokens ascend: `control-xs` 10px, `control-sm` 12px, `control-md` 13px (fields), `control-lg` 14px (settings tabs), `input` 16px, `panel` 20px, `library-panel` 32px, `card` 64px. Buttons, menu items, segmented switches, top-bar inputs and sidebar rows are pills: the control-shape rule in the components layer gives them 999px with the `superellipse(1.5)` corner shape. Don't add `rounded-*` to those elements unless you mean to change the shape; a utility now wins. Use `control-shape-none` to opt a button out.

Use `Button` and `IconButton` from `src/components/ui/button.tsx` for new buttons. Variants are `secondary` (default), `primary`, `danger` and `danger-ghost`. Text sizes are `md` (40px), `lg` (44px) and `toolbar` (44px top bar; padding stays with the caller). Icon sizes are `sm` (32px), `md` (40px) and `lg` (44px). Base UI triggers that render their own button take `buttonClassName()` or `iconButtonClassName()` instead.

Other shared pieces live beside it in `src/components/ui/`:
- **Tooltip** (`tooltip.tsx`): wraps any trigger element. Toolbar controls use the default 350ms delay; folder and tag previews use 100ms. Set `describe={false}` when the tooltip repeats the accessible name. Select triggers that compose their own Base UI tooltip use `TooltipContent`. Never add a native `title` to a control.
- **SegmentedControl**: two-choice switches. The `icon` variant serves the library layout and note edit/preview; the `text` variant serves the viewers, note format and gallery mode.
- **RadioCard** for selectable radio options (pill-shaped in every dialog; don't override its radius), **TextField** for labelled single-line inputs, and `menuItemClassName()` for menu, select and context-menu items.

Action menus (`role="menu"`) scroll in a native `ui-scrollbar` container, not the registry ScrollArea: its focusable viewport would sit between the menu and its items. Select popups keep ScrollArea, because their `role="listbox"` element sits inside the viewport.

Headers inside dialogs, drawers and previews are plain `div`s, so the library top bar stays the page's only banner landmark.

# Library cards and media controls

Use `ItemTypeIcon` for item identity and `ItemTypeBadge` for grid previews. Put the badge at the bottom-end of the preview: bottom-right in English, matching the image-count badge. Use one glyph; do not repeat PDF, TXT, MD, or another type as adjacent text. A gallery count is the exception: show its number beside the images glyph. Keep selection and action buttons at the top of the card.

PDF and TXT use the installed file icons, with their extensions drawn into the glyph. MD uses the same folded file outline with MD lettering. Use the shared semantic type colors: PDF red, TXT blue, MD purple, notes amber, images green, links cyan, and videos pink. Use the same type glyph and color in list thumbnails and quick-preview headers. Action icons stay neutral or use their existing status colors.

Badges use 16px glyphs in a 32px-high surface. `library-card-media-chrome` supplies the same translucent surface, 12px radius, and squircle corner shape to badges and card controls. Avoid a maximum radius on these small icon surfaces so they retain flat sides, including in browsers without corner-shape support. The surface is dark in dark mode and light in light mode. Icons use the brighter `item-*-on-media` colors in dark mode and darker semantic type colors in light mode. Bottom and end insets share the corner-control inset minus the 8px media border: currently 14px inside the preview, matching the top controls' distance from the visible preview edge. Their accessible labels identify the type and gallery count; color is an additional cue.

Concentric radius math applies to the card and its full preview: 64px = 56px + 8px. Floating icon controls keep their own shared radius token rather than treating the 32px controls as scaled copies of the entire card. Collection and tag pills retain their approved maximum-radius control shape.

PDF grid covers show the first page as an image. CSS uses its intrinsic proportions with `width: 100%` and `height: auto`, including landscape and square pages. Do not give loaded PDF covers a fixed page ratio or calculate their displayed height in JavaScript. Thumbnail rendering stays lazy, bounded, and disposable.

Use `MediaViewerToolbar` for image quick previews and PDF viewers. Keep view choices on the left, navigation in the middle, and zoom on the right. At narrow widths, navigation moves to its own row. Scroll is always the last choice: Fit | Scroll, Pages | Scroll, or Slides | Scroll.

## Card content

Grid cards share the `--card-*` tokens in `src/app/styles/` (control geometry in `tokens.css`, footer spacing in `library-content.css`). Keep the 64px outer curve, 8px card inset, and 56px inner curve. Bare image cards keep the full 8px bottom inset; cards with footer content use 2px outer bottom padding in addition to the footer's own padding. Footers use 16px horizontal padding, 10px above their title, 12px below their content, and 6px between rows. Titles are 16px medium with a 22px line height. Truncate to one line; link cards without an OG asset may show two lines. Website descriptions are 12px secondary text, one line with an OG asset or two without one. Source hosts and file metadata are 11px muted text with a 16px line height.

Use `CardSource` for external source hosts on links and images, including images with captions. It always includes the external-arrow glyph. A local filename has no external arrow. PDFs retain their original filename when it differs from their title beyond the extension.

Use `CardNote` for personal notes and image captions: a Note glyph for plain text or an MD glyph for Markdown, followed by one truncated 13px line in the primary text color. The visible row is 24px high with an expanded hit area and an 8px gap after the source. Only show it when there is content. It opens the Keepall item; link titles and source hosts open the website. Keep details and editing actions in the item page, preview, and action menu.

Collections and tags use separate `library-card-metadata-pill` buttons with the same raised surface, maximum radius with squircle-style ends, 32px height, 8px horizontal padding, and 6px icon gap. Use `rounded-full` with the shared `superellipse(1.5)` control corner shape. The collection stays left and tags right. Each has its own interaction.

Place the collection and tag pill edges 16px from the outer card, 6px outward from the corner controls. Pills retain 8px horizontal padding and both icons lead their labels. The folder glyph starts at the footer's 24px content inset, aligned with the source and note icon slots above it. Source favicons remain 11px, centered in a 16px slot. Source and note rows have no extra horizontal offset. Corner controls retain their 32px visible surfaces and 44px click targets, with centers 38px from the edges. Type badges and the action glyph share the right column; gallery counts precede the glyph.

## List rows

The item list has a 44px columns menu between the Grid/List switch and Preview. Reuse ShellTopMenu with a trigger-only columns glyph and plain text options. Auto fits up to three columns with a 440px minimum column width; explicit 1, 2, or 3 choices force that count. Use equal 4px gaps in both directions, truncate titles and secondary text, and compact metadata at narrow column widths. Keep the choice in the columns URL parameter through filters, reloads, and layout switches. Virtualize large lists in the same columns, keeping focused items mounted and committing fast scroll ranges synchronously. Up/down moves between rows; left/right follows result order.

List view uses plain 64px rows with hover/focus emphasis, a 28px outer control squircle radius, an 8px inset, and a 4px row gap. A 48px media slot spans the title and one secondary line; its 20px radius is the outer radius minus the inset, and nested images inherit its control squircle shape. Favicons fill the same media slot without loading OG assets; intrinsic padding in a favicon file can still make its logo look smaller. Titles start directly beside the media. Type glyphs and attached Note or MD actions use 20px glyphs in 24px slots and lead the line below the title, followed by a gallery count, source, caption, note excerpt, or distinct filename. Omit filler such as “Saved locally” when there is no secondary text. The right side contains collections and tag counts using `LibraryCardMetadata`; narrow rows show the folder glyph and tag count. Tags open the shared compact popup rather than expanding the row or measuring tag widths. The popup is 192px wide with a 6px inset and concentric inner squircle radii; touch keeps larger targets. Search excerpts remain available when needed.

Shell dropdowns use the tags popup’s 6px inset and compact 28px rows, with concentric panel squircle corners for options and the gliding highlight. Touch rows remain 40px. Folder-name, attached-note, and tag-preview tooltips open after 100ms. The tag preview lists names without actions and closes when the tag dropdown opens.

Library toolbar controls use Base UI tooltips with the shared editor-tooltip styling, a 350ms delay, and keyboard focus support. Remove native title attributes from toolbar controls and library titles, type badges, sources, pins, and metadata. Preserve accessible names and the full content through item navigation.

Icon-only note actions show a styled tooltip on hover or keyboard focus. Normalize and bound the excerpt to 240 characters, show at most four lines, and fade longer previews. Never put the full note in a native `title` tooltip. Clicking still opens the full item.

The primary title link covers the whole list row, preserving native link navigation and modifier clicks. Source links, note actions, metadata pills, selection, and menus stay above that target with their own behavior. Trash rows do not have a navigation target.

All collections retain their animated folder artwork in list view, scaled to 75% of the original list size. All tags use an 84×72px media collage with type glyphs for text and unavailable media; omit text excerpts and overlay badges inside these tiny tiles. Both use a 14px name and 12px count, with identical alignment and control spacing. Use three columns above 72rem of available panel width, two above 48rem, and one below. Rows fill their columns so selection backgrounds have equal widths; menus align at the trailing edge in normal flex flow with at least a 12px gap from the text. Stretch the primary link across the row while keeping selection and menus above it. Folder mini preview frames use an 8px outer radius, 3px inset, and 5px inner radius, with inherited squircle corners through image and PDF wrappers. Reserve 72px at the leading edge for selection outside the artwork. Reuse LibrarySelectionControl and MoreIcon with the shared library-card-media-chrome colors, including selected and hover states, and the shared maximally rounded control squircle. Both surfaces are 40px with 44px hit targets. Center controls vertically and keep selection 16px from the leading edge. Independent translate keeps press scaling from moving selection. Selection appears on hover, keyboard focus, or during selection; hidden controls ignore pointer input.

Large lists measure their actual item nodes and mount a newly visible range synchronously during scrolling, while keeping offscreen rows virtualized and the keyboard-focused item mounted. Pass a stable viewport ref to `ScrollPanel`: recreating its callback ref can disconnect the virtualizer during a render. List selection and action controls center with the individual `translate` property so their press-scale transform cannot move them out of place.

Organization surfaces explicitly use the panel squircle shape. Their links inherit the parent's radius, and thumbnail images and PDF wrappers inherit the enclosing preview's radius and shape. Floating organization selection and menu surfaces use the same maximally rounded squircle as Sort: a 999px radius with the shared control corner shape. Library list selection and menus use that shape too. Grid tag preview badges derive their radius from the 10px preview radius minus the 8px badge inset. The shared circular selection glyph remains unchanged.

## Reading previews

Notes, MD, and TXT share `LibraryReadingCard`. Place the title and file metadata or edit date below the reading inset. Use the reading surface so the inset is dark in dark mode and light in light mode. Short excerpts shrink to their content with a 96px minimum inset; long excerpts cap at 216px. Reserve the bottom space for the type badge. Excerpts use 13px text, 14px semibold Markdown headings, and a bottom fade over the final 48px. Cards have no nested text scrollbar or content-height measurement in JavaScript. Show a note's title row only when a title was saved; an untitled note appears once as its reading excerpt, and a pinned one keeps its pin beside the edit date. The note page shows the saved title, or "Note" when there is none, in the header, and never repeats the first line as a second heading above the body.

Markdown frontmatter is quiet, bounded plain metadata in the preview. The original document stays intact. Preview links, images, HTML, and inputs cannot become active content. Search highlighting still applies to body and metadata. TXT identifies imported `.txt` files; plain written notes use Note and Markdown notes use MD.

Markdown checklist boxes are clickable only on a note's own page, where a click saves the note with that one `[ ]` or `[x]` flipped. Everywhere else (cards, quick previews, the inspector, documents, captions, link notes, agent review, capture previews) they stay disabled. Each box is named by its item's text, and a task's text starts on the list indent on every line, so wrapped lines line up with the first.

## Library startup

Cold startup shows placeholders only after 150ms. Item grids use CSS masonry with varied media proportions, while list placeholders follow the selected column count. All collections reuse the existing folder artwork; All tags use preview collages. Organization placeholders follow their own grid and list breakpoints rather than item-list column preferences. Keep placeholders noninteractive and bound them to twelve entries.

Loading surfaces pulse gently through opacity on a 1.6-second loop, with no shimmer dependency. When the data is ready, keep the skeleton behind the content during one moderate-tier reveal; remove it after the handoff. Fast reads skip the reveal, and filtering, organizing, scrolling, and background refreshes do not replay it. Reduced motion disables pulses and entrances. Direct item routes keep the Library header and content/details zones while reading local data.

Grid/List switches use a moderate-tier React view-transition crossfade of the content alone, tagged `library-layout`. Keep the scrolling viewport and toolbar mounted. Disable individual image/document morphs for this transition type so the content fades as one surface; preserve them for item navigation. Search, filters, and startup do not activate this transition. Unsupported runtimes and reduced motion switch layouts directly.

PDF thumbnail slots stay white from their first paint through the rendered page. Loading does not introduce a temporary PDF glyph; reserve recovery glyphs and messages for failures. Images and favicons fade in only after load, over their stable media slot; decoded thumbnails skip the fade when remounted. Initialize PDF thumbnails from the existing bounded memory cache so Grid/List switches and virtual scrolling do not replay loading placeholders. Native image proportions remain the layout authority.

Reserve media proportions from the small derived `previewLayouts` cache before thumbnails load. Existing previews learn their dimensions when first rendered; later starts can reserve that space immediately. Read cache records after mount, never original file bytes at startup. Cache writes do not change the library's backup revision; replacing a backup discards the cache atomically, and startup prunes dimensions for unused assets. Saved file contents and backup formats remain unchanged.

## Preview and settings loading

Settings reuse Base UI's panel transition lifecycle for an 8px directional slide over the slow motion tier. The incoming panel reaches full opacity over the fast tier. Keep the outgoing panel stationary and opaque for 120ms, then fade it over the moderate exit tier so it finishes with the incoming slide. Put the outgoing panel outside layout, below the incoming panel, and keep it inert and hidden from assistive technology. Keep the panel container unclipped so moving borders, curves, and focus rings remain intact. Panels remain mounted to retain field values; initial hydration has no entrance. The existing tab indicator moves with a moderate transform transition, vertically on desktop and horizontally on mobile. Its prehydration indicator and selected-tab fallback use identical control radii and corner shapes. Storage status reserves its value and meter space. Initial reads use delayed placeholders; refreshes retain values and update them without a fade. Animate meter updates with scale rather than width. Reduced motion switches panels and the indicator immediately.

PDF viewers reuse the already-rendered first-page cover until the live page and selectable text finish painting. Cold viewers keep the actual disabled toolbar above a white paper placeholder, using cached proportions when available. Reveal only the initial standalone page. Page navigation keeps the previous canvas until its replacement is ready; virtual scroll pages do not replay an entrance.

Text documents use bounded reading-line placeholders and the same delayed startup handoff as the library. Video quick previews retain the media area while loading, then reveal the native player when metadata is ready. Keep playback controls and error recovery intact. Reduced motion disables these reveals and pulses. Keyboard browsing, search, and background refreshes do not introduce staggered motion.

## Popup motion and text fields

Use `uiMotion` for interaction timing and its derived CSS variables for CSS transitions. Menus use the fast tier, drawers the moderate tier, and dialogs the slow tier; dismissals use the paired, quicker exit. Popup transforms follow the resolved side after collision handling. Keep the existing cover morph and icon-swap timings separate.

The root `MotionProvider` respects the system's reduced-motion setting. CSS popups keep their opacity fade but drop scaling and sliding; drawers appear in place. Standalone motion components must also guard their exit transforms.

Top-bar selects use `MenuHoverList` for one moving highlight that follows Base UI's existing pointer and keyboard target. Measure layout offsets only when that target or the list changes, batch measurements into one animation frame, and animate only the highlight's transform. Keep the existing row fill until a usable measurement exists.

Searchable collection and tag menus use natural content height with a viewport cap; scroll only when their results exceed it. Small text inputs, textareas, and native selects use 16px text on touch devices while retaining desktop sizing.

Dialog backdrops blur what's behind them, except dialogs people type in continuously, such as the jump palette: those add `ui-backdrop-plain`. A full-screen blur repaints behind every keystroke and highlight change, which measured about three times slower per arrow-key frame.

## Scrolling panels

Use the registry `ScrollArea` for capture and organizer drawer bodies, organization browsing, and shared dialog content. Constrain the outer box, put `scroll-fade` on `viewportClassName`, and put padding on its content. Keep headers and action footers outside the scrolling box. Compose the installed component without editing it.

Desktop thumbs widen from 4px to 6px on hover inside a 10px track. The thumb tint (`bg-scrollbar-thumb`, `-hover`, `-active`) resolves through `light-dark()`, so it follows `data-theme` and any local `color-scheme`, and touch uses native overflow. Scroll areas do not reserve a scrollbar gutter; fades stay on the viewport so the track remains usable. The registry component's forwarded ref targets its outer box. Use `ScrollPanel` when a virtualizer, reading-position handler, or image viewer needs a real viewport ref or viewport attributes. Keep `data-document-scroll` on that viewport so PDF page jumps and sticky controls use the correct scroller. `ScrollTextarea` composes the same track around a native textarea viewport, preserving labels, selection, caret scrolling, and keyboard shortcuts.


About and Help retain window scrolling for scroll-driven scenes, sticky navigation, and article anchors. Their native window scrollbar uses the same thumb roles; the public pages set `color-scheme: dark`, so it stays light-on-dark whatever the library's theme preference. Help guide contents use the shared vertical track on desktop and horizontal track on narrow screens. Decorative screenshots and demo crops remain non-scrolling.

Desktop sidebar rows use 36px height and 12px section spacing; mobile keeps its larger targets. The resize hairline is hidden at rest and stops short of rounded corners, fading at both ends. Click or Enter toggles the existing icon rail. Drag width follows the pointer without a spring; collapse previews use moderate motion and normal toggles use slow motion. Reduced motion applies widths immediately. Freeze only the library viewport during resizing and motion, leaving the top toolbar responsive. Escape and pointer cancellation restore the previous width without saving a drag preview.

# Interface text and languages

The app's interface language is a device preference, like the theme: `keepall-language-v1` in localStorage, defaulting to the browser's languages, applied to `<html lang>` by an init script before the first paint. App routes carry no locale segment, so offline caching, the extension bridge and saved item links keep their URLs. The server renders English; client components switch to the saved language when they hydrate. Server components that render app text need a client child to translate it.

Text lives in `src/i18n/messages/en.ts`, grouped by component, as ICU messages. A key holds a whole sentence with its `{placeholders}` and plurals inside; never build a sentence from fragments or from a word plus an `s`. Components read it with `useTranslations("Component")`, which types keys and arguments against English. Pass `useFormatLocale()` to `toLocaleDateString`, `Intl.NumberFormat` and the like: it keeps the browser's region within the interface language (en-GB dates for an en-GB browser) and is undefined on the server, which is the runtime default. Agent-facing text, such as context packs and MCP output, stays in US English. File names, extensions, commands and other strings a translation must not alter go in as `{placeholders}`. Product names (Keepall, Chrome, Claude Code) stay in the message text; translators leave them as they are. An error raised in `src/domain` or `src/persistence` carries a `code` (see `ShortcutValidationError`), and the component maps the code to a message; its English `message` stays for logs. ICU `{n, number}` and plural `#` format with the interface language, not the browser's region. That is accepted everywhere, so a number formatted with `useFormatLocale()` can group digits differently from an ICU count beside it (en-IN `1,00,000` against `100,000`).

The Chrome extension follows Chrome's interface language through `chrome.i18n` instead, with its own catalogue and conventions in `extension/README.md` ("Interface text").

The pseudo-locale `en-XA` accents every letter, stretches text by about a third and brackets each message. Outside production it appears in Settings → General → Language and in Storybook's Language toolbar: unbracketed English is text that never reached the catalogue, and a clipped bracket is a layout with no room for translation. The Language row stays hidden while only one language ships.

French (`src/i18n/messages/fr.ts` and `fr/*.ts`, mirroring the English files) is the first translation. Typecheck fails when a French file misses or adds a key, so a new English key lands with its French in the same change. `src/i18n/catalogue-parity.test.ts` checks each French message keeps its English arguments, select cases and rich tags. French follows the glossary already in the catalogue (élément, collection, étiquette, « Non classés », corbeille, sauvegarde), uses « vous », sentence case, ’ apostrophes, « guillemets » with no-break spaces, a no-break space before “:” and a narrow one before “;”, “?” and “!”. A message whose wording would agree with a `{placeholder}`’s gender or number is rephrased instead.

# Design-system gate

`pnpm lint` runs `@shadcn/lint` through ESLint and Stylelint on `src/app/styles/`. The policy and its reasons:

- Raw colours, unknown classes and inline styles are errors. Keepall's own CSS classes count as known (the config reads them from `src/**/*.css`), as do a few hook classes that tests or the extension select by name.
- Arbitrary values are errors except layout geometry (calc/min/viewport sizes, grid tracks, z layers), `rounded-[inherit]` and `transition-[…]` property lists. Prefer the Tailwind scale or a CSS variable shorthand such as `h-(--item-viewer-height)` over an arbitrary `var()` value in square brackets.
- An inline `style` may carry runtime values: custom properties, transform, width, height, aspect ratio and grid tracks are allowed outright; anything else needs an `eslint-disable-next-line shadcn/no-inline-styles -- <reason>`.
- Restyling a design-system component is a warning. `Button` and `IconButton` own their size and shape: callers place them with margin; only `Button size="toolbar"` takes `px-*` from the caller. `ScrollArea`, `ScrollPanel` and `ScrollTextarea` accept layout, spacing and shape, plus `ui-field` and `scroll-fade`.
- Files in `TRANSLATED_FILES` (`eslint.config.mjs`) may not write text straight into JSX or into text attributes such as `aria-label` and `placeholder`. Add a file to the list when its strings move to the catalogue, so it cannot slip back.
- In `src/app/styles/`, only `tokens.css` may write literal colours; mask properties are exempt because black and transparent there set alpha.

