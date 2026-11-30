import type { ComponentType } from "react";
import type { SiteLanguage, SitePath } from "../../website-routes";
import { PrivacyPolicy } from "./policy";
import { PrivacyPolicyFr } from "./policy.fr";
import { PrivacyPolicyAr } from "./policy.ar";
import { PrivacyPolicyEs } from "./policy.es";

/** The privacy policy in each language, given the page's link builder. */
export const privacyPolicies: Record<SiteLanguage, ComponentType<{ path: SitePath }>> = {
  en: PrivacyPolicy,
  fr: PrivacyPolicyFr,
  ar: PrivacyPolicyAr,
  es: PrivacyPolicyEs,
};
