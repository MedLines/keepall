import type { ComponentType } from "react";
import type { SiteLanguage, SitePath } from "../website-routes";
import { ExtensionPrivacyPolicy } from "./policy";
import { ExtensionPrivacyPolicyFr } from "./policy.fr";

/** The extension privacy policy in each language, given the page's link builder. */
export const extensionPrivacyPolicies: Record<SiteLanguage, ComponentType<{ path: SitePath }>> = {
  en: ExtensionPrivacyPolicy,
  fr: ExtensionPrivacyPolicyFr,
};
