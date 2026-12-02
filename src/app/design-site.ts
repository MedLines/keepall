/** The design site's own host. next.config.ts rewrites it to /design, so design.keepall.app/colors is /design/colors. */
export const DESIGN_HOST = "design.keepall.app";
export const DESIGN_ORIGIN = `https://${DESIGN_HOST}`;

/** Where the design site lives on the product's hosts (www.keepall.app/design, localhost/design). */
export const DESIGN_BASE = "/design";

/**
 * A design page's path on the current host: "" is the introduction. On the design host the site sits
 * at the root (/colors); everywhere else under /design (/design/colors).
 */
export function designPath(slug: string, onDesignHost: boolean): string {
  if (onDesignHost) return `/${slug}`;
  return slug ? `${DESIGN_BASE}/${slug}` : DESIGN_BASE;
}

/** The design page slug a path names on either host: /design/colors and /colors are "colors"; /design and / are "". */
export function designSlugFromPath(pathname: string): string {
  const path = pathname.replace(/\/+$/, "");
  if (path === DESIGN_BASE) return "";
  if (path.startsWith(`${DESIGN_BASE}/`)) return path.slice(DESIGN_BASE.length + 1);
  return path.replace(/^\//, "");
}

export type DesignGroup = "foundations" | "typography" | "components";

export type DesignPage = {
  /** The URL segment, "" for the introduction. */
  slug: string;
  /** The page's name in the SiteDesign.pages catalogue. */
  name: DesignPageName;
  group: DesignGroup | null;
};

export type DesignPageName =
  | "introduction" | "brand" | "colors" | "radius" | "shadows" | "motion" | "icons" | "type"
  | "button" | "confirmDialog" | "contextMenu" | "dialog" | "documentIcon" | "drawer" | "menu" | "menuHoverList"
  | "modalDialog" | "radioCard" | "scrollArea" | "scrollPanel" | "scrollTextarea" | "segmentedControl" | "select"
  | "sideDrawer" | "tabs" | "textField" | "toaster" | "tooltip";

const page = (slug: string, name: DesignPageName, group: DesignGroup | null): DesignPage => ({ slug, name, group });

/** Every page in sidebar order. Components are alphabetical, one per part in src/components/ui (providers left out; the Select and Menu pages show ShellTopMenu and RowActionMenu). */
export const DESIGN_PAGES: readonly DesignPage[] = [
  page("", "introduction", null),
  page("brand", "brand", "foundations"),
  page("colors", "colors", "foundations"),
  page("radius", "radius", "foundations"),
  page("shadows", "shadows", "foundations"),
  page("motion", "motion", "foundations"),
  page("icons", "icons", "foundations"),
  page("type", "type", "typography"),
  page("button", "button", "components"),
  page("confirm-dialog", "confirmDialog", "components"),
  page("context-menu", "contextMenu", "components"),
  page("dialog", "dialog", "components"),
  page("document-icon", "documentIcon", "components"),
  page("drawer", "drawer", "components"),
  page("menu", "menu", "components"),
  page("menu-hover-list", "menuHoverList", "components"),
  page("modal-dialog", "modalDialog", "components"),
  page("radio-card", "radioCard", "components"),
  page("scroll-area", "scrollArea", "components"),
  page("scroll-panel", "scrollPanel", "components"),
  page("scroll-textarea", "scrollTextarea", "components"),
  page("segmented-control", "segmentedControl", "components"),
  page("select", "select", "components"),
  page("side-drawer", "sideDrawer", "components"),
  page("tabs", "tabs", "components"),
  page("text-field", "textField", "components"),
  page("toaster", "toaster", "components"),
  page("tooltip", "tooltip", "components"),
];

export const DESIGN_GROUPS: readonly DesignGroup[] = ["foundations", "typography", "components"];

/** The pages before and after `slug`, for the Previous and Next cards. */
export function designNeighbours(slug: string): { previous: DesignPage | null; next: DesignPage | null } {
  const index = DESIGN_PAGES.findIndex((entry) => entry.slug === slug);
  return { previous: index > 0 ? DESIGN_PAGES[index - 1] : null, next: index >= 0 && index < DESIGN_PAGES.length - 1 ? DESIGN_PAGES[index + 1] : null };
}
