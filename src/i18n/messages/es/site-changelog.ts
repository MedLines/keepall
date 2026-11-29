import type { CatalogueOf } from "../en";
import type { siteChangelogMessages as english } from "../en/site-changelog";

/** Spanish text for ../en/site-changelog.ts, key for key. */
export const siteChangelogMessages: CatalogueOf<typeof english> = {
  SiteChangelog: {
    metaTitle: "Novedades · Keepall",
    metaDescription: "Funciones nuevas, mejoras útiles y correcciones de Keepall, desde la lectura sin conexión y las herramientas de imagen hasta las importaciones y las copias de seguridad.",
    title: "Novedades",
    eyebrow: "Actualizaciones de Keepall",
    description: "Funciones nuevas, mejoras útiles y correcciones. Esto es lo que ha cambiado en su biblioteca.",
    monthsLabel: "Meses del registro de novedades",
    /** The month links at the top of the page. */
    months: {
      october: "Octubre",
      september: "Septiembre",
      august: "Agosto",
    },
    /** An entry's date link. The date is already formatted, such as "October 19, 2026". */
    entryLink: "Enlace a {date}: {title}",
    latest: "Última actualización",
    /** Headings of an entry's lists of changes. */
    kinds: {
      new: "Nuevo",
      improved: "Mejorado",
      fixed: "Corregido",
    },
    guidesLabel: "Ayuda sobre {title}",
    helpPrompt: "¿Busca los pasos?",
    helpLink: "Explorar las guías de ayuda",
  },
};
