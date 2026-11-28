import type { ComponentType } from "react";
import type { SiteLanguage, SitePath } from "../website-routes";
import { PrivacyPolicy } from "./policy";

/** The privacy policy in each language, given the page's link builder. French reuses English until policy.fr.tsx exists. */
export const privacyPolicies: Record<SiteLanguage, ComponentType<{ path: SitePath }>> = {
  en: PrivacyPolicy,
  fr: PrivacyPolicy,
};
