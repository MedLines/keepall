# Keepall UI index

Every part in `src/components/ui`, one line each: what it is for, when its neighbour fits better, and where to import it from. Check here before concluding Keepall lacks a part. How to assemble and style them is in the `keepall-design-system` skill; colours, radii and type sizes are in the `keepall-tokens` skill.

The parts sit on two levels, and the folder says which:

- `primitives/` holds the base parts: one Base UI part, library or element in Keepall's styling, plus the class helpers, motion values and providers they share. A primitive may use another primitive's surface or helper (Select reuses Menu's popup), never a composed part.
- `composed/` holds finished pieces built from primitives with a fixed layout and Keepall's own wording or behaviour, which several screens reuse: a dialog with its header and footer, a drawer with its close button, a dropdown or action menu with its trigger. They take plain props (text, nodes, callbacks) and never read the library's data or a route; anything that does stays in `src/app`.

Reach for a composed part first, and for its primitives only when it does not fit. Imports run primitives → composed → `src/app`, never back (`design-system/one-way-imports`).

## Composed

### Dialogs and drawers

- ModalDialog: modal with a fixed header and footer and a scrolling body, for forms and editors (`compact` or `editor` size). Use ConfirmDialog for a destructive yes or no question. `@/components/ui/composed/modal-dialog`
- ConfirmDialog: modal that confirms a destructive action, with the danger button and no dismissal while busy. Use ModalDialog for anything that is not destructive. `@/components/ui/composed/confirm-dialog`
- SideDrawer: panel that slides in from an edge with a title header and close button, for capture and organizing flows. Use ModalDialog for a centred task. `@/components/ui/composed/side-drawer`
- OrganizerDrawer: SideDrawer with a scrolling body, an error line and a full-width Done footer, which cannot be dismissed while `disabled`; for organizing one item or a selection. Use SideDrawer for a drawer with no Done footer or its own actions. `@/components/ui/composed/organizer-drawer`
- sideDrawerHeaderStyles: the class strings of SideDrawer's header, heading, title, description and close button, shared with the extension's capture drawer so both look the same. Use SideDrawer itself in the app. `@/components/ui/composed/side-drawer-styles`

### Menus

- ShellTopMenu: single-choice dropdown built on Select, for the top bar (`toolbar`) and forms (`field`); use it instead of a native select or a hand-built Select. `@/components/ui/composed/shell-top-menu`
- RowActionMenu: action menu for one card or row, opened from its More button or by right-click, with the same actions both ways. Use Menu or ContextMenu alone when only one way opens it. `@/components/ui/composed/row-action-menu`

### Forms and choices

- NoteFormatControl: plain text or Markdown switch for a note's format, with its icons and labels. Use SegmentedControl for any other two-way choice. `@/components/ui/composed/note-format-control`

## Primitives

### Actions

- Button: text button for every action; the variant names its role (one primary per surface, danger only to confirm a destructive dialog) and the size its placement. Use IconButton when an icon alone says what it does. `@/components/ui/primitives/button`
- IconButton: square icon-only button (close, more, toolbar toggles) with a required aria-label and usually a Tooltip. Use Button when the action needs words. `@/components/ui/primitives/button`

### Forms and choices

- TextField: labelled single-line input for dialogs and forms. Use fieldClassName for a bare input whose label sits elsewhere, and ScrollTextarea for several lines. `@/components/ui/primitives/text-field`
- ScrollTextarea: multi-line text input inside the shared scrollbar track. Use TextField for one line. `@/components/ui/primitives/scroll-textarea`
- RadioCard: full-width radio option for picking one of a few choices in a dialog or settings panel; the whole card is the click target. Use SegmentedControl for a two-way view mode and Select for a longer list. `@/components/ui/primitives/radio-card`
- SegmentedControl: two-choice switch with one side always on, for view modes (grid or list, edit or preview). Use NoteFormatControl for a note's plain or Markdown format, Button for an action and Select for three or more choices. `@/components/ui/primitives/segmented-control`
- Select: Base UI parts for picking a value from a list, on the shared menu surface. For a top-bar or settings dropdown use ShellTopMenu, which is built on it; use Menu when the entries run actions rather than set a value. `@/components/ui/primitives/select`

### Menus

- Menu: Base UI parts for a list of actions opened from a trigger. Use ContextMenu for right-click or long press, and RowActionMenu for a card or row that needs both. `@/components/ui/primitives/menu`
- ContextMenu: Base UI parts for actions opened by right-click or long press, sharing Menu's popup and separator. Use Menu for a visible trigger. `@/components/ui/primitives/context-menu`
- MenuHoverList: wraps the items inside a Select.List so one highlight glides between them for pointer and keyboard, as in the top-bar selects. `@/components/ui/primitives/menu-hover-list`

### Overlays

- Dialog: Base UI dialog parts for a modal surface neither ModalDialog nor ConfirmDialog fits, such as the wide note compare view or a palette. `@/components/ui/primitives/dialog`
- Drawer: the Base UI drawer parts under SideDrawer. Reach for it only when SideDrawer's header does not fit. `@/components/ui/primitives/drawer`
- Tooltip: hover and focus hint around any trigger element, usually an IconButton. Use TooltipContent when the trigger already composes its own tooltip root. `@/components/ui/primitives/tooltip`
- TooltipContent: the tooltip surface alone (portal, positioner, popup) for a root composed elsewhere, such as a Select trigger. Use Tooltip everywhere else. `@/components/ui/primitives/tooltip`
- TooltipProvider: shares one open delay across a group of neighbouring tooltips, such as a toolbar or a colour palette. `@/components/ui/primitives/tooltip`
- TooltipPrimitive: Base UI's tooltip parts, paired with TooltipContent, for a trigger that composes its own root. Use Tooltip unless the trigger is itself a Base UI part. `@/components/ui/primitives/tooltip`
- Toaster: mounted once in the app layout; `toast()` from the same module shows a notice on website pages such as Contact. Library undo and status notices use the top bar's notice slot instead. `@/components/ui/primitives/toaster`

### Navigation

- Tabs: Base UI parts for switching panels in place, as the Settings sections do. Use SegmentedControl for a two-way view switch with no panels. `@/components/ui/primitives/tabs`

### Media and structure

- ScrollArea: scrolling box with Keepall's thin overlay scrollbar (native scrolling on touch), for drawer, dialog and panel bodies and Select lists. Use ScrollPanel when code needs the viewport element, and, inside an action menu, a native box with its bar hidden (`ui-scrollbar-hidden scroll-fade`; `keepall/scroll-container` fails a native scroller that shows its bar). `@/components/ui/primitives/scroll-area`
- ScrollPanel: ScrollArea that hands out its real viewport element, for virtualized lists, reading position and media viewers. Use ScrollArea when nothing reads the viewport. `@/components/ui/primitives/scroll-panel`
- ScrollBar: the shared scrollbar track inside ScrollArea, ScrollPanel and ScrollTextarea. App code composes one of those three instead. `@/components/ui/primitives/scroll-area`
- Icons: every interface glyph as a named component (CloseIcon, MoreIcon, ArrowLeftIcon, …), drawn from Hugeicons; directional ones mirror in right-to-left layouts. Use DocumentIcon for a file type. `@/components/ui/primitives/icons`
- DocumentIcon: file glyph for PDF, TXT and MD with the extension drawn in. Use ItemTypeIcon (`src/app/item-type-icon.tsx`) for an item's type everywhere else. `@/components/ui/primitives/document-icon`

### Providers

- MotionProvider: makes Motion follow the system reduced-motion setting; mounted once in the app layout. `@/components/ui/primitives/motion-provider`
- DirectionProvider: hands the reading direction to Base UI parts, for Storybook and tests only; the app gets it from LanguageDirectionProvider (`src/i18n/site-language.tsx`). `@/components/ui/primitives/direction-provider`

### Class helpers and motion values

- buttonClassName: Button's classes for a Base UI part that renders its own button, such as Menu.Trigger or Dialog.Close. `@/components/ui/primitives/button`
- iconButtonClassName: IconButton's classes for a Base UI part that renders its own icon-only button; give it an aria-label. `@/components/ui/primitives/button`
- fieldClassName: TextField's input classes and closed heights (sm, md, lg) for a bare input whose label is drawn elsewhere, sized to match the buttons in its row. `@/components/ui/primitives/text-field`
- menuItemClassName: classes for every Menu, ContextMenu and Select item, in the default or danger tone. `@/components/ui/primitives/menu-item`
- withBaseClass: puts a wrapper's shared classes ahead of a caller's on a Base UI part; used inside `src/components/ui/primitives` only. `@/components/ui/primitives/base-ui-class`
- uiMotion: the fast, moderate and slow spring tiers for Motion, with motionCssVariables exposing them to CSS on the app body. `@/components/ui/primitives/motion-tokens`
