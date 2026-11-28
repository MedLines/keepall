import type { ComponentType } from "react";
import type { SiteLanguage, SitePath } from "../website-routes";
import { ExtensionPrivacyPolicy } from "./policy";

/** The extension privacy policy in each language, given the page's link builder. French reuses English until policy.fr.tsx exists. */
export const extensionPrivacyPolicies: Record<SiteLanguage, ComponentType<{ path: SitePath }>> = {
  en: ExtensionPrivacyPolicy,
  fr: ExtensionPrivacyPolicy,
};
