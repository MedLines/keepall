# Keepall UI index

Every part in `src/components/ui`, one line each: what it is for, when its neighbour fits better, and where to import it from. Check here before concluding Keepall lacks a part. How to assemble and style them is in the `keepall-design-system` skill; colours, radii and type sizes are in the `keepall-tokens` skill.

## Actions

- Button: text button for every action; the variant names its role (one primary per surface, danger only to confirm a destructive dialog) and the size its placement. Use IconButton when an icon alone says what it does. `@/components/ui/button`
- IconButton: square icon-only button (close, more, toolbar toggles) with a required aria-label and usually a Tooltip. Use Button when the action needs words. `@/components/ui/button`

## Forms and choices

- TextField: labelled single-line input for dialogs and forms. Use fieldClassName for a bare input whose label sits elsewhere, and ScrollTextarea for several lines. `@/components/ui/text-field`
- ScrollTextarea: multi-line text input inside the shared scrollbar track. Use TextField for one line. `@/components/ui/scroll-textarea`
- RadioCard: full-width radio option for picking one of a few choices in a dialog or settings panel; the whole card is the click target. Use SegmentedControl for a two-way view mode and Select for a longer list. `@/components/ui/radio-card`
- SegmentedControl: two-choice switch with one side always on, for view modes (grid or list, edit or preview). Use Button for an action and Select for three or more choices. `@/components/ui/segmented-control`
- Select: Base UI parts for picking a value from a list, on the shared menu surface. For a top-bar or settings dropdown use ShellTopMenu (`src/app/shell-top-menu.tsx`), which is built on it; use Menu when the entries run actions rather than set a value. `@/components/ui/select`

## Menus

- Menu: Base UI parts for a list of actions opened from a trigger. Use ContextMenu for right-click or long press, and RowActionMenu (`src/app/row-action-menu.tsx`) for a card or row that needs both. `@/components/ui/menu`
- ContextMenu: Base UI parts for actions opened by right-click or long press, sharing Menu's popup and separator. Use Menu for a visible trigger. `@/components/ui/context-menu`
- MenuHoverList: wraps the items inside a Select.List so one highlight glides between them for pointer and keyboard, as in the top-bar selects. `@/components/ui/menu-hover-list`

## Overlays

- ModalDialog: modal with a fixed header and footer and a scrolling body, for forms and editors (`compact` or `editor` size). Use ConfirmDialog for a destructive yes or no question. `@/components/ui/modal-dialog`
- ConfirmDialog: modal that confirms a destructive action, with the danger button and no dismissal while busy. Use ModalDialog for anything that is not destructive. `@/components/ui/confirm-dialog`
- Dialog: Base UI dialog parts for a modal surface neither ModalDialog nor ConfirmDialog fits, such as the wide note compare view or a palette. `@/components/ui/dialog`
- SideDrawer: panel that slides in from an edge with a title header and close button, for capture and organizing flows. Use ModalDialog for a centred task. `@/components/ui/side-drawer`
- Drawer: the Base UI drawer parts under SideDrawer. Reach for it only when SideDrawer's header does not fit. `@/components/ui/drawer`
- Tooltip: hover and focus hint around any trigger element, usually an IconButton. Use TooltipContent when the trigger already composes its own tooltip root. `@/components/ui/tooltip`
- TooltipContent: the tooltip surface alone (portal, positioner, popup) for a root composed elsewhere, such as a Select trigger. Use Tooltip everywhere else. `@/components/ui/tooltip`
- TooltipProvider: shares one open delay across a group of neighbouring tooltips, such as a toolbar or a colour palette. `@/components/ui/tooltip`
- TooltipPrimitive: Base UI's tooltip parts, paired with TooltipContent, for a trigger that composes its own root. Use Tooltip unless the trigger is itself a Base UI part. `@/components/ui/tooltip`
- Toaster: mounted once in the app layout; `toast()` from the same module shows a notice on website pages such as Contact. Library undo and status notices use the top bar's notice slot instead. `@/components/ui/toaster`

## Navigation

- Tabs: Base UI parts for switching panels in place, as the Settings sections do. Use SegmentedControl for a two-way view switch with no panels. `@/components/ui/tabs`

## Media and structure

- ScrollArea: scrolling box with Keepall's thin overlay scrollbar (native scrolling on touch), for drawer, dialog and panel bodies and Select lists. Use ScrollPanel when code needs the viewport element, and, inside an action menu, a native box with its bar hidden (`ui-scrollbar-hidden scroll-fade`; `keepall/scroll-container` fails a native scroller that shows its bar). `@/components/ui/scroll-area`
- ScrollPanel: ScrollArea that hands out its real viewport element, for virtualized lists, reading position and media viewers. Use ScrollArea when nothing reads the viewport. `@/components/ui/scroll-panel`
- ScrollBar: the shared scrollbar track inside ScrollArea, ScrollPanel and ScrollTextarea. App code composes one of those three instead. `@/components/ui/scroll-area`
- Icons: every interface glyph as a named component (CloseIcon, MoreIcon, ArrowLeftIcon, …), drawn from Hugeicons; directional ones mirror in right-to-left layouts. Use DocumentIcon for a file type. `@/components/ui/icons`
- DocumentIcon: file glyph for PDF, TXT and MD with the extension drawn in. Use ItemTypeIcon (`src/app/item-type-icon.tsx`) for an item's type everywhere else. `@/components/ui/document-icon`

## Providers

- MotionProvider: makes Motion follow the system reduced-motion setting; mounted once in the app layout. `@/components/ui/motion-provider`
- DirectionProvider: hands the reading direction to Base UI parts, for Storybook and tests only; the app gets it from LanguageDirectionProvider (`src/i18n/site-language.tsx`). `@/components/ui/direction-provider`

## Class helpers and motion values

- buttonClassName: Button's classes for a Base UI part that renders its own button, such as Menu.Trigger or Dialog.Close. `@/components/ui/button`
- iconButtonClassName: IconButton's classes for a Base UI part that renders its own icon-only button; give it an aria-label. `@/components/ui/button`
- fieldClassName: TextField's input classes and closed heights (sm, md, lg) for a bare input whose label is drawn elsewhere, sized to match the buttons in its row. `@/components/ui/text-field`
- menuItemClassName: classes for every Menu, ContextMenu and Select item, in the default or danger tone. `@/components/ui/menu-item`
- withBaseClass: puts a wrapper's shared classes ahead of a caller's on a Base UI part; used inside `src/components/ui` only. `@/components/ui/base-ui-class`
- sideDrawerHeaderStyles: the class strings of SideDrawer's header, heading, title, description and close button, shared with the extension's capture drawer so both look the same. Use SideDrawer itself in the app. `@/components/ui/side-drawer-styles`
- uiMotion: the fast, moderate and slow spring tiers for Motion, with motionCssVariables exposing them to CSS on the app body. `@/components/ui/motion-tokens`
