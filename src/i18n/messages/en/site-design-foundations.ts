/**
 * English text of the design site's foundation and typography pages (brand, radius, shadows, motion,
 * icons, type). It spreads into the SiteDesign namespace in ./site-design.ts, so the keys read as
 * SiteDesign.radius.lede and so on; it lives apart so the component pages' text never interleaves with it.
 */
export const siteDesignFoundationsMessages = {
  brand: {
    lede: "The Keepall mark and wordmark, as the app and the website draw them.",
    wordmark: "keepall",
    sections: {
      wordmark: { title: "Wordmark", description: "The mark beside the name, in lowercase Inter Semibold with tight tracking. Site headers set the mark at 32 px." },
      mark: { title: "Mark", description: "Three stacked layers. When the link around it is hovered or focused, the top and bottom layers part by 3 px." },
      appIcons: { title: "App icons", description: "The icons the install manifest lists. The maskable icon sits on a dark tile with room for the platform’s crop." },
      colors: { title: "Mark colors", description: "The fill of each layer, read from the mark’s SVG files." },
    },
    anyIcon: "Any purpose · {size}",
    maskableIcon: "Maskable · {size}",
    layers: {
      bottom: "Bottom layer",
      middle: "Middle layer",
      top: "Top layer",
    },
  },
  radius: {
    lede: "Corner radii grow from small controls to the library panel. Buttons, menu items and switches are pills and take none of these.",
    sections: {
      scale: { title: "Scale", description: "Every radius token, smallest first." },
      shape: { title: "Corner shape", description: "Where the browser supports corner-shape, corners are smoothed rather than round. Other browsers draw plain round corners." },
    },
    tokens: {
      "control-xs": "Extra small control",
      "control-sm": "Small control",
      "control-md": "Medium control",
      "control-lg": "Large control",
      "control-xl": "Extra large control",
      input: "Input",
      panel: "Panel",
      "library-panel": "Library panel",
      card: "Card",
    },
    withCornerShape: "With corner shape",
    withoutCornerShape: "Without",
    shapes: {
      control: "Pills: buttons, menu items, switches and sidebar rows",
      panel: "Panels: the library panel, cards and card media",
    },
  },
  shadows: {
    lede: "Shadows lift a surface off the canvas. Each layer’s color is a token per theme, deeper in the dark theme.",
    sections: {
      elevation: { title: "Elevation", description: "Every shadow token on a surface, in the light theme and the dark one." },
    },
    tokens: {
      edge: "Edge",
      "thumbnail-edge": "Thumbnail edge",
      card: "Card",
      "action-primary": "Primary action",
      "action-primary-hover": "Primary action hover",
      panel: "Panel",
      menu: "Menu",
      inspect: "Inspector",
      image: "Image",
    },
  },
  motion: {
    lede: "Springs for things that open and close, short timings for presses and reveals. With reduced motion on, things fade in place instead of moving.",
    sections: {
      tiers: { title: "Spring tiers", description: "The three uiMotion springs. Each closes faster than it opens. Play runs a tier forward, and again runs it back." },
      timings: { title: "Timings", description: "Fixed durations for CSS transitions outside the spring tiers." },
      easing: { title: "Easing", description: "The shared curve for CSS transitions." },
    },
    tiers: {
      fast: { name: "Fast", use: "Menus and popovers", play: "Play fast" },
      moderate: { name: "Moderate", use: "Drawers", play: "Play moderate" },
      slow: { name: "Slow", use: "Dialogs", play: "Play slow" },
    },
    tierDetail: "{enter} ms in · {exit} ms out · bounce {bounce}",
    durations: {
      quick: "Quick: presses and quick fades",
      glide: "Glide: indicators and reveals",
      flourish: "Flourish: logo, folder art and settings",
    },
    delays: {
      placeholder: "Placeholder delay: wait before a loading placeholder shows",
    },
    easings: {
      standard: "Standard",
    },
  },
  icons: {
    lede: "Hugeicons glyphs, each wrapped as a named component so the set stays closed. A missing glyph is added to the set, never imported from Hugeicons directly.",
    sections: {
      set: { title: "The set", description: "Every icon renders at {size} px with a {stroke} stroke and is hidden from assistive technology, so the control around it carries the name." },
      direction: { title: "Right to left", description: "Icons that point along the line mirror in a right-to-left layout. The rest keep their direction, including play, rewind and the external-link arrow." },
      files: { title: "File types", description: "File types have their own icon, drawn per format." },
    },
    mirrors: "Mirrors",
    leftToRight: "Left to right",
    rightToLeft: "Right to left",
    documentIconLink: "See Document icon",
  },
  type: {
    lede: "Inter for everything, with a system Arabic face for Arabic script. Eleven sizes and three weights cover the interface.",
    sections: {
      families: { title: "Families", description: "Each family as its full stack, first choice first." },
      scale: { title: "Scale", description: "Every size the interface uses, smallest first. Long-form reading content keeps its own relative scale." },
      weights: { title: "Weights", description: "Regular for body text, medium for labels and row titles, semibold for headings." },
      tracking: { title: "Tracking", description: "Letter spacing for headings and for small uppercase labels." },
    },
    families: {
      sans: "Sans",
      mono: "Mono",
    },
    specimen: "Aa",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789",
    arabicSample: "مكتبة شخصية لكل ما تحفظه",
    sample: "Keep the links, notes and files worth finding again.",
    steps: {
      "2xs": "Group labels and shortcut hints",
      meta: "Counts and inline code",
      xs: "Captions, details and badges",
      compact: "Panel details",
      sm: "Body text and controls",
      md: "Search fields",
      base: "Large buttons and item titles",
      xl: "Dialog titles",
      heading: "Page headings",
      "2xl": "Library heading on phones",
      display: "Library heading on wider screens",
    },
    weights: {
      normal: "Regular",
      medium: "Medium",
      semibold: "Semibold",
    },
    tracking: {
      heading: "Headings",
      eyebrow: "Eyebrow labels",
    },
    trackingSample: "Reading list",
  },
} as const;
