import type { NamespaceKeys, NestedKeyOf } from "use-intl/core";
import { PSEUDO_LANGUAGE, type Language } from "./locales";
import { en } from "./messages/en";
import { fr } from "./messages/fr";
import { pseudoCatalogue } from "./pseudo";

/** A top-level or nested group of the catalogue, such as "ThemeControl" or "SiteShell". */
export type Namespace = NamespaceKeys<typeof en, NestedKeyOf<typeof en>>;

let pseudo: typeof en | undefined;

/** The message catalogue for a language. No React here, so Server Components can use it (see ./server.ts). */
export function catalogue(language: Language): typeof en {
  // Every catalogue matches English key for key (Messages); the cast keeps English's literal types for checking.
  if (language === "fr") return fr as typeof en;
  if (language !== PSEUDO_LANGUAGE) return en;
  pseudo ??= pseudoCatalogue(en);
  return pseudo;
}
