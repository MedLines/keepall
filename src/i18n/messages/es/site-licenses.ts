import type { CatalogueOf } from "../en";
import type { siteLicensesMessages as english } from "../en/site-licenses";

/** Spanish text for ../en/site-licenses.ts, key for key. */
export const siteLicensesMessages: CatalogueOf<typeof english> = {
  SiteLicenses: {
    metaTitle: "Licencias de código abierto · Keepall",
    metaDescription: "Los paquetes, fuentes y archivos de código abierto que distribuye Keepall, con el texto de licencia y los avisos de cada uno.",
    eyebrow: "Créditos",
    title: "Licencias de código abierto",
    description: "Keepall se basa en software de código abierto. Aquí están todos los paquetes, fuentes y archivos que distribuye este sitio, con su licencia.",
    ownLicense: "El código de Keepall se publica bajo la <license>licencia MIT</license>. La extensión de Chrome incluye los avisos del código que integra en su archivo THIRD_PARTY_NOTICES.txt.",
    summary: "Esta versión incluye {packages, plural, one {# paquete} other {# paquetes}} y {files, plural, one {# componente copiado o compilado} other {# componentes copiados o compilados}} en ellos, bajo {licenses, plural, one {# licencia} other {# licencias}}. Cada nombre enlaza con su proyecto.",
    licensesNav: "Licencias de esta versión",
    groupCount: "{count, plural, one {# elemento} other {# elementos}}",
    version: "Versión {version}",
    licenseText: "Texto de la licencia",
    sharedLicenseText: "Texto de licencia compartido por {count, plural, one {# elemento} other {estos # elementos}}",
    noticeText: "Archivo NOTICE",
  },
};
