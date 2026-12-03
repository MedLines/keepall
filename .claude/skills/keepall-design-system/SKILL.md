---
name: keepall-design-system
description: How Keepall's UI parts in src/components/ui are organised, styled and assembled, with the rules lint and review hold them to. Use when writing or editing UI in Keepall.
---

# Keepall design system

Find the part in `src/components/ui/INDEX.md` first, then build with the conventions and assemblies below. Colour, radius, type and shadow classes come from the `keepall-tokens` skill. The reasoning behind each spec (button geometry, scroll containers, motion tiers, right-to-left) lives in `docs/interface-conventions.md`; open the section for the surface you touch.

## Structure

- `src/components/ui` holds the design system on two levels, one flat folder each, with `INDEX.md` listing both:
  - `primitives/`: one Base UI part, library or element in Keepall's styling (`button.tsx`, `menu.tsx`, `dialog.tsx`, `tooltip.tsx`, `icons.tsx`), plus the class helpers, motion values and providers they share.
  - `composed/`: finished pieces built from primitives with a fixed layout and Keepall's own wording or behaviour, reused by several screens (`confirm-dialog.tsx`, `modal-dialog.tsx`, `side-drawer.tsx`, `organizer-drawer.tsx`, `note-format-control.tsx`, `shell-top-menu.tsx`, `row-action-menu.tsx`). They take plain props and never read the library's data or a route.
- One kebab-case file per part (`side-drawer.tsx` exports `SideDrawer`), with its `*.stories.tsx` and `*.test.tsx` beside it in the same folder. Story titles follow the folder: `UI/Primitives/<Part>` or `UI/Composed/<Part>` (the icon catalogues stay under `Foundations/`).
- Import each part from its own file, `@/components/ui/primitives/<part>` or `@/components/ui/composed/<part>`. There is no barrel file. Inside one folder, files import each other by `./<part>`.
- `src/components` has no other folders. Product composites that read library data or a route live flat in `src/app` (`library-card-details.tsx`, `item-type-icon.tsx`), and routes under `src/app/(app)`.
- Imports run `primitives/` → `composed/` → `src/app`, never back, with no exceptions (`design-system/one-way-imports`). A primitive that needs a composed part's piece takes it through props. Styles the app's capture drawer shares with a part live beside the part (`composed/side-drawer-styles.ts`), and `src/app/capture-styles.ts` reads them from there.
- Base UI enters the app only through the wrappers in `src/components/ui/primitives`; `@base-ui/react` is imported nowhere else (type-only imports pass).
- A new file in `src/components/ui` needs the maintainer's go-ahead first. Until then, compose it in `src/app` from existing parts and call it _invented_ in your report. A part moves from `src/app` to `composed/` once a second screen needs it, it takes only plain props, and the maintainer agrees.

## Conventions

- Each part's JSDoc opens with one purpose sentence and ends with an `@import` line. `pnpm ds:manifest` turns those into `design-system/manifest.code.json`, so a composite in `src/app` with an `@import` line appears there too.
- Visual choices are closed unions in the component file: `ButtonVariant`, `ButtonSize` (`xs` `sm` `md` `lg`), `IconButtonSize` (`sm` `md` `lg`), `FieldSize`, `ModalDialog`'s `size` (`compact` `editor`), `SegmentedControl`'s `variant` (`icon` `text`). A new look is a new value in that union.
- `className` on `Button` and `IconButton` places them: margin, width (text buttons only), flex or grid placement, alignment, order, position. Scroll containers (`ScrollArea`, `ScrollPanel`, `ScrollTextarea`) also take spacing, shape, `ui-field` and `scroll-fade`.
- An element that cannot be the component itself takes the component's classes: `buttonClassName()` or `iconButtonClassName()` on Base UI triggers and close buttons, `menuItemClassName()` on every Menu, ContextMenu and Select item, `fieldClassName({ size })` on a bare input, with the `size` of the buttons in its row.
- Wrappers keep Base UI's part names (`Menu.Root`, `Select.Popup`). They are objects, so a part's props type is `ComponentProps<typeof Menu.Popup>`. `Menu.Popup`, `ContextMenu.Popup` and `Select.Popup` already carry the menu surface, and the `Separator`s the hairline: the caller adds width and placement only.
- Stacking layers: menus and context menus `z-[60]`, drawers `z-[70]`, dialogs `z-[80]`, a dialog over a dialog and top-bar select popups `z-[90]`, tooltips `z-[100]`. A popover opened from inside another layer goes one step above its host (note tooltips in cards and Quick Preview use `z-[90]`).
- New UI, in `src/app` as well, ships with a `*.stories.tsx` beside it on invented fixtures at `.example` domains.

## Assemblies

`complete-composition` in `oxlint.config.mts` fails a root that is missing a required part. These are full assemblies to copy; titles, backdrops and indicators are optional to the rule but expected here.

Menu, from a More button:

```tsx
<Menu.Root modal={false}>
  <Menu.Trigger className={iconButtonClassName()} aria-label={t("itemActions")}><MoreIcon /></Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner align="end" sideOffset={4} collisionPadding={8} className="z-[60]">
      <Menu.Popup aria-label={t("itemActions")} className="w-56">
        <Menu.Item className={menuItemClassName()} onClick={onEdit}><EditIcon />{t("edit")}</Menu.Item>
        <Menu.Separator />
        <Menu.Item className={menuItemClassName({ tone: "danger" })} onClick={onTrash}><DeleteIcon />{t("moveToTrash")}</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
```

ContextMenu is the same tree with `ContextMenu.Trigger` wrapping the element that is right-clicked. A card or row that offers both uses `RowActionMenu` from `@/components/ui/composed/row-action-menu`.

Select, as the top bar builds it (`ShellTopMenu` already wraps this; reach for the parts only when it does not fit):

```tsx
<Select.Root value={value} onValueChange={(next) => next !== null && onChange(next)} items={options}>
  <Select.Trigger className={buttonClassName()} aria-label={t("sort")}>
    <Select.Value />
    <ChevronDownIcon />
  </Select.Trigger>
  <Select.Portal>
    <Select.Positioner align="start" alignItemWithTrigger={false} sideOffset={8} collisionPadding={8} className="z-[90]">
      <Select.Popup className="shell-select-popup flex min-w-[max(9rem,var(--anchor-width))] flex-col overflow-hidden">
        <ScrollArea className="flex min-h-0 flex-col" viewportClassName="min-h-0 flex-1">
          <Select.List aria-label={t("sort")}>
            <MenuHoverList>
              {options.map((option) => (
                <Select.Item key={option.value} value={option.value} className={menuItemClassName({ className: "shell-select-option" })}>
                  <Select.ItemText className="min-w-0 flex-1">{option.label}</Select.ItemText>
                  <Select.ItemIndicator><CheckIcon /></Select.ItemIndicator>
                </Select.Item>
              ))}
            </MenuHoverList>
          </Select.List>
        </ScrollArea>
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>
```

Dialog, for a surface `ModalDialog` and `ConfirmDialog` do not cover:

```tsx
<Dialog.Root open={open} onOpenChange={onOpenChange}>
  <Dialog.Portal>
    <Dialog.Backdrop className="ui-backdrop fixed inset-0 z-[80]" />
    <Dialog.Viewport className="fixed inset-0 z-[80]">
      <ScrollPanel className="size-full" viewportProps={{ tabIndex: -1 }} contentClassName="grid min-h-full place-items-center p-4">
      <Dialog.Popup className="confirm-dialog-popup ui-popover flex w-full max-w-xl flex-col overflow-hidden p-0 outline-none">
        <div className="flex items-start gap-4 border-b border-border-control px-6 py-5">
          <div className="min-w-0 flex-1">
            <Dialog.Title className="text-xl font-semibold text-text-primary">{t("title")}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-text-secondary">{t("description")}</Dialog.Description>
          </div>
          <Dialog.Close aria-label={t("close")} className={iconButtonClassName()}><CloseIcon /></Dialog.Close>
        </div>
        {body}
      </Dialog.Popup>
      </ScrollPanel>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>
```

ModalDialog, for a form (Ctrl or Cmd + Enter submits it; footer buttons match the other buttons in the dialog):

```tsx
<ModalDialog open={open} busy={busy} title={t("title")} description={t("description")} onOpenChange={onOpenChange}
  onSubmit={save}
  footer={<>
    <Button size="lg" disabled={busy} onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
    <Button type="submit" variant="primary" size="lg" disabled={busy}>{busy ? t("saving") : t("save")}</Button>
  </>}>
  <TextField label={t("titleLabel")} value={title} disabled={busy} onChange={(event) => setTitle(event.target.value)} />
</ModalDialog>
```

SideDrawer, with its body in a ScrollArea and any action footer outside it:

```tsx
<SideDrawer open={open} side={side} title={t("title")} description={t("description")} onOpenChange={(next) => onOpenChange(next)}>
  <ScrollArea className="min-h-0 flex-1" viewportClassName="scroll-fade overscroll-contain">
    <div className="flex flex-col gap-5 p-6">{body}</div>
  </ScrollArea>
</SideDrawer>
```

An organizing flow with a Done footer uses `OrganizerDrawer` from `@/components/ui/composed/organizer-drawer`, which wraps this assembly.

`side` is physical: pass `"left"` when `document.documentElement.dir` is `"rtl"`. The raw `Drawer` parts follow the Dialog tree with `Drawer.Content` inside `Drawer.Popup`, at `z-[70]`; `drawer.stories.tsx` has the full tree.

Tabs, as Settings builds them:

```tsx
<Tabs.Root value={section} onValueChange={setSection}>
  <Tabs.List aria-label={t("tabsLabel")} activateOnFocus className="settings-tab-list relative isolate grid grid-cols-3 gap-1 md:flex md:flex-col">
    {sections.map(({ value, icon: Icon }) => (
      <Tabs.Tab key={value} value={value} className="settings-tab relative z-10 flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-text-secondary data-[active]:text-text-primary">
        <Icon /><span>{t(value)}</span>
      </Tabs.Tab>
    ))}
    <Tabs.Indicator renderBeforeHydration className="settings-tab-indicator" />
  </Tabs.List>
  {sections.map(({ value }) => <Tabs.Panel key={value} value={value} keepMounted>{panels[value]}</Tabs.Panel>)}
</Tabs.Root>
```

Tooltip around a trigger, and the primitive pair for a trigger that is itself a Base UI part:

```tsx
<Tooltip content={t("close")} describe={false}>
  <IconButton aria-label={t("close")} onClick={onClose}><CloseIcon /></IconButton>
</Tooltip>

<TooltipPrimitive.Root>
  <Select.Root value={value} onValueChange={onChange}>
    <Select.Trigger render={<TooltipPrimitive.Trigger delay={350} />} aria-describedby={tooltipId} className={buttonClassName()}>
      <Select.Value /><ChevronDownIcon />
    </Select.Trigger>
    {/* Portal, Positioner and Popup as in the Select assembly */}
  </Select.Root>
  <TooltipContent id={tooltipId}>{t("sortValue", { value: label })}</TooltipContent>
</TooltipPrimitive.Root>
```

`tooltipId` comes from `useId()`. `describe={false}` when the tooltip repeats the accessible name. Toolbars use the default 350ms delay and folder or tag previews 100ms; a row of tooltipped controls shares one `TooltipProvider`.

## Rules

- Not a plain `<button>` element: `Button` or `IconButton`. Exception: a row part sized by its row, marked `data-row-part` with a disable comment (three exist; see "Design tokens and controls" in the conventions doc).
- Not `h-*`, `px-*`, `gap-*`, `text-*`, `font-*`, `rounded-*` or colour classes on a button: its `size` and `variant` props. Text beside an icon goes in an element; `Button` wraps a bare string itself.
- Not `variant="primary"` twice on one surface: one primary, `secondary` for the rest. Not `danger` outside a destructive confirmation: `danger-ghost` for a destructive entry point such as Empty Trash.
- Not a native `title`: `Tooltip`.
- Not `@base-ui/react/<part>`: `@/components/ui/primitives/<part>`.
- Not `../primitives/<part>` or `@/components/ui/<part>`: `@/components/ui/primitives/<part>` or `@/components/ui/composed/<part>`, the folder the part sits in (`INDEX.md` names it).
- Not a hand-built `fixed inset-0` layer: `ModalDialog`, `ConfirmDialog`, `SideDrawer` or the `Dialog` parts. Exception: the full item viewer (`item-route-viewer.tsx`), a route that must render in the route's commit for its view transition; it carries a `no-rebuilt-primitives` disable comment and keeps Tab inside with `wrapTab` from `primitives/dialog.tsx`.
- Scroll with `ScrollArea`, `ScrollPanel` (when code needs the viewport element) or `ScrollTextarea`, never an `overflow-auto` or `overflow-y-auto` box: the browser would draw its own scrollbar. A `Menu` or `ContextMenu` popup scrolls in a native box with its bar hidden, `ui-scrollbar-hidden scroll-fade overflow-y-auto` as in `row-action-menu.tsx`, because ScrollArea's focusable viewport would sit between `role="menu"` and its items; menus never show a native scrollbar. Select popups keep `ScrollArea`. `keepall/scroll-container` enforces this; anything else native takes `oxlint-disable-next-line keepall/scroll-container -- <why>`.
- Not a toast or inline banner for undo and status in the library: `LibraryTopBar`'s `notice` slot, as `UndoNotice` does.
- Not a type word or `DocumentIcon` for an item's type: `ItemTypeIcon` and `ItemTypeBadge` from `@/app/item-type-icon`.
- Not an icon from `@hugeicons/*` directly: a named export of `@/components/ui/primitives/icons`. A missing glyph is added there as one `ShellIcon` line, with `directional` if it points along the line. Exception: the website illustrations in `about-page.tsx` and `help/guide-visual.tsx`.
- Not `side="left"` or `"right"` on a tooltip or popover: `"inline-start"` or `"inline-end"`.
- Not a Tailwind palette class such as `bg-sky-50` (it generates nothing): a role from the `keepall-tokens` skill.
- Not a fixed value in an inline `style`: a class. An inline `style` carries only runtime values (measured geometry, motion values); a property outside `COMPUTED_STYLE_PROPERTIES` in `oxlint.config.mts` also needs an `eslint-disable` comment that says why.

## Where things live

| What | Where |
| --- | --- |
| Index of every part | `src/components/ui/INDEX.md`, checked by `design-system/index-in-sync` |
| Tokens and theme roles | `src/app/styles/tokens.css`; lookup in the `keepall-tokens` skill |
| Shared CSS classes (`ui-control`, `ui-menu-popup`, `ui-field`) | `src/app/styles/components.css` |
| Specs and judgment calls | `docs/interface-conventions.md`; a newly settled call goes there |
| Lint gate | `oxlint.config.mts` (outtrue is the `design-system` plugin), `lint/keepall-plugin.mjs`, `lint/rtl-plugin.mjs`, baseline `lint/design-system-baseline.json` |
| Rendered button check | `pnpm test:buttons` (`e2e/button-spec.spec.ts`) |
| Live props and stories | Storybook (`pnpm storybook`), read through the `keepall-storybook` MCP server |
| Generated component manifest | `design-system/manifest.code.json` (`pnpm ds:manifest`) |

## Keep it current

A change that adds, renames or removes a part, a variant or a rule updates its `INDEX.md` line and this skill in the same commit. When the maintainer corrects a choice this file is silent on, write that rule into Rules and mention the new rule when you report back.
