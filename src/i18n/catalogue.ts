import type { NamespaceKeys, NestedKeyOf } from "use-intl/core";
import { PSEUDO_LANGUAGE, RTL_PSEUDO_LANGUAGE, type Language } from "./locales";
import { en } from "./messages/en";
import { ar } from "./messages/ar";
import { es } from "./messages/es";
import { fr } from "./messages/fr";
import { pseudoCatalogue, pseudoRtlMessage } from "./pseudo";

/** A top-level or nested group of the catalogue, such as "ThemeControl" or "SiteShell". */
export type Namespace = NamespaceKeys<typeof en, NestedKeyOf<typeof en>>;

let pseudo: typeof en | undefined;
let pseudoRtl: typeof en | undefined;

/** The message catalogue for a language. No React here, so Server Components can use it (see ./server.ts). */
export function catalogue(language: Language): typeof en {
  // Every catalogue matches English key for key (Messages); the cast keeps English's literal types for checking.
  if (language === "fr") return fr as typeof en;
  if (language === "ar") return ar as typeof en;
  if (language === "es") return es as typeof en;
  if (language === PSEUDO_LANGUAGE) return pseudo ??= pseudoCatalogue(en);
  if (language === RTL_PSEUDO_LANGUAGE) return pseudoRtl ??= pseudoCatalogue(en, pseudoRtlMessage);
  return en;
}
