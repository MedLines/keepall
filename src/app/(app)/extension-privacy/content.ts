import type { ComponentType } from "react";
import type { SiteLanguage, SitePath } from "../../website-routes";
import { ExtensionPrivacyPolicy } from "./policy";
import { ExtensionPrivacyPolicyFr } from "./policy.fr";
import { ExtensionPrivacyPolicyAr } from "./policy.ar";
import { ExtensionPrivacyPolicyEs } from "./policy.es";

/** The extension privacy policy in each language, given the page's link builder. */
export const extensionPrivacyPolicies: Record<SiteLanguage, ComponentType<{ path: SitePath }>> = {
  en: ExtensionPrivacyPolicy,
  fr: ExtensionPrivacyPolicyFr,
  ar: ExtensionPrivacyPolicyAr,
  es: ExtensionPrivacyPolicyEs,
};
