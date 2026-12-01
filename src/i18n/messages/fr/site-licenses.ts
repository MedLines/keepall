import type { CatalogueOf } from "../en";
import type { siteLicensesMessages as english } from "../en/site-licenses";

/** French text for ../en/site-licenses.ts, key for key. */
export const siteLicensesMessages: CatalogueOf<typeof english> = {
  SiteLicenses: {
    metaTitle: "Licences open source · Keepall",
    metaDescription: "Les paquets, polices et fichiers open source que Keepall distribue, avec le texte de licence et les mentions de chacun.",
    eyebrow: "Crédits",
    title: "Licences open source",
    description: "Keepall repose sur des logiciels open source. Voici chaque paquet, police et fichier que ce site distribue, avec sa licence.",
    ownLicense: "Le code de Keepall est publié sous <license>licence MIT</license>. L’extension Chrome contient les mentions du code qu’elle intègre dans son fichier THIRD_PARTY_NOTICES.txt.",
    summary: "Cette version comprend {packages, plural, one {# paquet} other {# paquets}} et {files, plural, one {# composant copié ou compilé} other {# composants copiés ou compilés}} dans ceux-ci, sous {licenses, plural, one {# licence} other {# licences}}. Chaque nom renvoie vers son projet.",
    licensesNav: "Licences de cette version",
    groupCount: "{count, plural, one {# élément} other {# éléments}}",
    version: "Version {version}",
    licenseText: "Texte de la licence",
    sharedLicenseText: "Texte de licence commun à {count, plural, one {# élément} other {ces # éléments}}",
    noticeText: "Fichier NOTICE",
  },
};
