/**
 * English text of the design site's pages for ScrollArea through Tooltip, spread into SiteDesign by
 * ./site-design.ts. Each example shows a place in the app; its caption names that place, and the app's
 * own text comes from the app's catalogue. Sample values here are invented. See ../en.ts for the conventions.
 */
export const siteDesignComponentsTwo = {
  usage: {
    title: "When to use",
    description: "Where this part fits, and what to reach for when it doesn’t.",
    use: "Use it for",
    instead: "Use something else",
  },
  samples: {
    note: "Check the low-water time before leaving. Bring the red torch and the small field guide.\nPark by the lifeboat station; the lane floods at high tide.\nLift stones slowly and put each one back the way it was.\nAnemones close when touched, so watch them from above.\nTake the coast path back if the beach is cut off.\nWrite down what you found before you forget it.\nNext time: the pools past the second headland.",
    markdown: "## Packing list\n\n**Bring:** boots, the field guide and a red torch.\n\n- Check the tide table the night before.\n- Leave an hour before low water.\n- Pack a towel and a dry pair of socks.\n\n## On the shore\n\nLift stones slowly and put each one back the way it was, with the weeds still on top. Anemones close when touched, so watch them from above, with the light behind you.\n\n## Afterwards\n\nWrite down what you found before you forget it, and mark the pools on the map for next time.",
    shortNote: "Bring the red torch.",
    title: "A beginner’s guide to tide pools",
    collectionOne: "Reading list",
    collectionTwo: "Weeknight recipes",
    collectionThree: "Weekend trips",
    tagOne: "coast",
    tagTwo: "weekend",
    caption: "Rock pool at low water, with anemones along the left edge and a crab under the ledge. Taken on the walk past the lifeboat station, an hour before the tide turned. The light was flat, so the colours are close to how they looked.",
  },
  unused: {
    title: "Not used in the app yet",
    description: "The component supports these, but no screen in the app uses them.",
  },
  scrollArea: {
    lede: "A scrolling box with Keepall’s thin overlay scrollbar, in place of the browser’s own. On touch screens it scrolls natively.",
    use: "Drawer, dialog and panel bodies, and the list inside a Select popup.",
    instead: "ScrollPanel when code needs the viewport element. Inside an action menu, a native box with its bar hidden and a faded edge.",
    sections: {
      inApp: { title: "In the app", description: "The bar rests narrow and faint, shows while you scroll or hover, and widens under the pointer. scroll-fade fades the edge the content scrolls under; when everything fits, no track is drawn." },
    },
    captions: {
      notePreview: "Note editor · Markdown preview",
      shortNote: "Note editor · Preview of a short note",
      reviewChoices: "Unsorted review · Collection choices",
      both: "Both directions",
    },
  },
  scrollPanel: {
    lede: "A ScrollArea that hands out its real viewport element, for virtualized lists, reading position and media viewers.",
    use: "Virtualized lists, a remembered reading position and media viewers, where code reads or scrolls the viewport.",
    instead: "ScrollArea when nothing reads the viewport.",
    sections: {
      inApp: { title: "In the app", description: "A panel that fills the space beside other parts takes flex min-h-0 flex-1 on the root and on the viewport, with scroll-fade and overscroll-contain on the viewport." },
    },
    captions: {
      previewNote: "Quick Preview · Note",
      previewCaption: "Quick Preview · Caption under an image",
      pdfPage: "Document viewer · PDF page zoomed in",
      horizontal: "Horizontal only",
    },
    pageLabel: "Page {number, number}",
  },
  scrollTextarea: {
    lede: "A multi-line text input that scrolls inside the shared scrollbar track, with native editing, selection and caret scrolling.",
    use: "Notes, descriptions and any text longer than one line.",
    instead: "TextField for a single line.",
    sections: {
      inApp: { title: "In the app", description: "Its height comes from the layout, not a size. The field look comes from ui-field and padding, as in each dialog." },
    },
    captions: {
      editItem: "Edit item dialog · Notes",
      noteEditor: "Note editor · Editing a note",
      captureNote: "Capture drawer · Note on a link, empty",
      documentSaving: "Edit document dialog · My note while saving",
    },
  },
  segmentedControl: {
    lede: "A two-choice switch with one side always on, for view modes such as grid or list, and edit or preview.",
    use: "A view mode with exactly two choices.",
    instead: "Button for an action, Select for three or more choices, and Tabs when each choice has its own panel.",
    sections: {
      inApp: { title: "In the app", description: "The icon variant is 44px with a tooltip on each choice. The text variant follows --viewer-control-size: 44px on item pages and 36px in Quick Preview. Disabled while a document loads." },
    },
    captions: {
      layout: "Library top bar · Grid or list",
      noteControls: "Note editor · Format, and edit or preview",
      pdfPage: "PDF on an item page · Pages or scroll",
      pdfPreview: "PDF in Quick Preview · 36px controls",
      pdfLoading: "PDF on an item page · While the document loads",
    },
  },
  select: {
    lede: "Base UI’s Select on the shared menu surface, for picking one value from a list. In the app it comes as ShellTopMenu.",
    use: "Choosing a value, such as a sort order or a language.",
    instead: "ShellTopMenu for a top-bar or settings dropdown, which is built on Select. Menu when the entries run actions.",
    sections: {
      inApp: { title: "In the app", description: "ShellTopMenu as each screen renders it. Open one to see the menu surface, the gliding highlight and the check on the chosen value." },
      held: { title: "Held open", description: "The sort menu’s Select parts held open in the page. ShellTopMenu itself is modal, so it can’t be held open in place." },
    },
    captions: {
      sort: "Library top bar · Sort",
      columns: "Library top bar · Columns in list view",
      typeFilter: "Library top bar · Type filter",
      held: "Library top bar · Sort, open",
      sm: "sm trigger · 32px",
    },
  },
  sideDrawer: {
    lede: "A panel that slides in from an edge, with a title header and a close button, for capture and organizing flows.",
    use: "Capturing and organizing, where the page behind stays in view.",
    instead: "ModalDialog for a centred task. The Drawer parts only when this header doesn’t fit.",
    sections: {
      live: { title: "Live", description: "The organizer drawer, opened from either edge. Its body scrolls in a ScrollArea and Done closes it; the backdrop and Escape do too." },
      held: { title: "Held open", description: "The organizer drawer’s composition held open in the page. While a change saves, its close button and Done are disabled." },
    },
    captions: {
      right: "Organizer drawer · From the right",
      left: "Organizer drawer · From the left, as in right-to-left layouts",
      held: "Organizer drawer",
      saving: "Organizer drawer · While saving",
    },
    open: "Organize",
  },
  tabs: {
    lede: "Base UI’s Tabs for switching panels in place, as the Settings sections do.",
    use: "Sections of one surface that each have their own panel, such as Settings.",
    instead: "SegmentedControl for a two-way view switch with no panels.",
    sections: {
      inApp: { title: "In the app", description: "The Settings sections: stacked beside the panel from medium screens, a row of labels without icons on a phone. Arrow keys move between tabs and open their panels." },
    },
    captions: {
      vertical: "Settings · From medium screens",
      horizontal: "Settings · On a phone",
    },
    panel: "The {section} panel shows here.",
  },
  textField: {
    lede: "A labelled single-line input for dialogs and forms. Its visible label is also its accessible name.",
    use: "One line of text in a dialog or form: a name, a title, a link.",
    instead: "ScrollTextarea for several lines. Input classes from fieldClassName for a bare input whose label sits elsewhere, such as the search box.",
    sections: {
      inApp: { title: "In the app", description: "Every TextField in the app is lg, 44px, with its label above, inside a dialog. A hint sits under the field; TextField has no error state, so the dialog says what is wrong." },
      bare: { title: "Bare field", description: "The library search box is a bare input on the same field classes, with its label hidden and an icon inside." },
    },
    captions: {
      editTitle: "Edit item dialog · Title",
      linkUrl: "Edit link dialog · URL left empty",
      packName: "Export context pack dialog · Pack name",
      documentSaving: "Edit document dialog · Title while saving",
      search: "Library top bar · Search",
      sizes: "sm 32px and md 36px",
    },
    samplePack: "Weekend reading",
    sampleFile: "weekend-reading.zip",
    sampleDocument: "Packing list",
    sizeSm: "Small field",
    sizeMd: "Medium field",
  },
  toaster: {
    lede: "Short notices from toast(), shown by the Toaster mounted once at the root. Website pages such as Contact use it.",
    use: "Confirming something on a website page, such as a sent message.",
    instead: "In the library, undo and status notices go in the top bar’s notice slot, never a toast.",
    sections: {
      live: { title: "Live", description: "The one toast in the app: the contact form’s success after a message is sent. It appears in the bottom corner at the end of the line and leaves on its own." },
      held: { title: "Held open", description: "The same toast held open in the page, in a second Toaster with its own id." },
    },
    captions: {
      live: "Contact form · After sending",
      held: "Contact form · Message sent",
      unused: "A plain notice and an error",
    },
    send: "Show the sent notice",
    plain: "Show a notice",
    error: "Show an error",
    plainMessage: "Saved to Keepall",
    errorMessage: "Couldn’t reach notes.example",
  },
  tooltip: {
    lede: "A hover and focus hint around a control, usually an icon button. Never a native title.",
    use: "Naming an icon-only control, or adding a shortcut or a detail to one.",
    instead: "TooltipContent with TooltipPrimitive when the trigger is itself a Base UI part, such as a Select trigger.",
    sections: {
      held: { title: "Held open", description: "Real tooltips held open in the page. Bottom is the default; cards use top and the collapsed sidebar inline-end, never left or right, so the hint mirrors in right-to-left layouts." },
      live: { title: "Live", description: "Hover or focus a control. Toolbar hints open after 350ms; card details after 100ms; a row of colour swatches shares one TooltipProvider, so moving along it doesn’t wait again." },
    },
    captions: {
      expand: "Library top bar · Expand sidebar",
      preview: "Library top bar · Preview, with its shortcut",
      collection: "Library card · Collection name",
      sidebar: "Collapsed sidebar · Destination name",
      theme: "Library top bar · Theme",
      undo: "Undo notice · Dismiss",
      metadata: "Library card · Collection and tags",
      palette: "Image tools · Colours",
      inlineStart: "inline-start",
    },
  },
} as const;
