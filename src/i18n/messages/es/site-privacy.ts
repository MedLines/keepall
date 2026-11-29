import type { CatalogueOf } from "../en";
import type { sitePrivacyMessages as english } from "../en/site-privacy";

/** Spanish text for ../en/site-privacy.ts, key for key. */
export const sitePrivacyMessages: CatalogueOf<typeof english> = {
  SitePrivacy: {
    metaTitle: "Privacidad · Keepall",
    metaDescription: "Cómo Keepall guarda su biblioteca local, usa servicios de red y gestiona las copias de seguridad y el almacenamiento del navegador.",
    title: "Privacidad",
    eyebrow: "Sus datos",
    description: "Su biblioteca vive en su navegador. Aquí verá qué se queda en este dispositivo, qué usa internet y cómo conservar una copia de recuperación.",
  },
  SiteExtensionPrivacy: {
    metaTitle: "Privacidad de Keepall Capture · Keepall",
    metaDescription: "Cómo la extensión de Chrome Keepall Capture gestiona los enlaces, notas, imágenes y archivos locales que guarda.",
    homeLabel: "Inicio de Keepall",
    backToLibrary: "Volver a la biblioteca",
    eyebrow: "Keepall Capture",
    title: "Privacidad",
    lastUpdated: "Última actualización: 21 de noviembre de 2026",
    intro: "Esta página trata sobre la extensión de Chrome. Lea la <privacy>página de privacidad general de Keepall</privacy> para saber sobre el almacenamiento del navegador, las solicitudes de red y las copias de seguridad.",
  },
};
