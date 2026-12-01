import { createTranslator } from "use-intl/core";
import { siteDesignMessages } from "./messages/en/site-design";

/**
 * The design site's text (the SiteDesign catalogue, ./messages/en/site-design.ts) lives outside the app's
 * catalogues, so app routes never download it: only the design site imports this module. The site renders in
 * English only; ar, es and fr keep a typed copy of every key (./messages/<language>/site-design.ts), checked by
 * catalogue-parity.test.ts.
 */
const designTranslator = createTranslator({ locale: "en", messages: siteDesignMessages, namespace: "SiteDesign" });

/** SiteDesign text for a design page (a Server Component). Keys and ICU arguments are typed, as with getTranslations. */
export function getDesignTranslations() {
  return designTranslator;
}

/** SiteDesign text for a client component of the design site. Keys and ICU arguments are typed, as with useTranslations. */
export function useDesignTranslations() {
  return designTranslator;
}
