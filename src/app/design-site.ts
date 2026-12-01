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
  /** False for pages the sidebar lists before they exist. */
  built: boolean;
};

export type DesignPageName =
  | "introduction" | "brand" | "colors" | "radius" | "shadows" | "motion" | "icons" | "type"
  | "button" | "confirmDialog" | "contextMenu" | "dialog" | "documentIcon" | "drawer" | "menu" | "menuHoverList"
  | "modalDialog" | "radioCard" | "scrollArea" | "scrollPanel" | "scrollTextarea" | "segmentedControl" | "select"
  | "sideDrawer" | "tabs" | "textField" | "toaster" | "tooltip";

const page = (slug: string, name: DesignPageName, group: DesignGroup | null, built = false): DesignPage => ({ slug, name, group, built });

/** Every page in sidebar order. Components are alphabetical, one per part in src/components/ui (providers left out). */
export const DESIGN_PAGES: readonly DesignPage[] = [
  page("", "introduction", null, true),
  page("brand", "brand", "foundations", true),
  page("colors", "colors", "foundations", true),
  page("radius", "radius", "foundations", true),
  page("shadows", "shadows", "foundations", true),
  page("motion", "motion", "foundations", true),
  page("icons", "icons", "foundations", true),
  page("type", "type", "typography", true),
  page("button", "button", "components", true),
  page("confirm-dialog", "confirmDialog", "components", true),
  page("context-menu", "contextMenu", "components", true),
  page("dialog", "dialog", "components", true),
  page("document-icon", "documentIcon", "components", true),
  page("drawer", "drawer", "components", true),
  page("menu", "menu", "components", true),
  page("menu-hover-list", "menuHoverList", "components", true),
  page("modal-dialog", "modalDialog", "components", true),
  page("radio-card", "radioCard", "components", true),
  page("scroll-area", "scrollArea", "components", true),
  page("scroll-panel", "scrollPanel", "components", true),
  page("scroll-textarea", "scrollTextarea", "components", true),
  page("segmented-control", "segmentedControl", "components", true),
  page("select", "select", "components", true),
  page("side-drawer", "sideDrawer", "components", true),
  page("tabs", "tabs", "components", true),
  page("text-field", "textField", "components", true),
  page("toaster", "toaster", "components", true),
  page("tooltip", "tooltip", "components", true),
];

export const DESIGN_GROUPS: readonly DesignGroup[] = ["foundations", "typography", "components"];

/** The built pages before and after `slug`, for the Previous and Next cards. */
export function designNeighbours(slug: string): { previous: DesignPage | null; next: DesignPage | null } {
  const built = DESIGN_PAGES.filter((entry) => entry.built);
  const index = built.findIndex((entry) => entry.slug === slug);
  return { previous: index > 0 ? built[index - 1] : null, next: index >= 0 && index < built.length - 1 ? built[index + 1] : null };
}
