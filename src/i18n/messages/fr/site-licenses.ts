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
    summary: "Cette version comprend {packages, plural, one {# paquet} other {# paquets}} et {files, plural, one {# fichier copié} other {# fichiers copiés}} depuis ceux-ci, sous {licenses, plural, one {# licence} other {# licences}}.",
    licensesNav: "Licences de cette version",
    groupCount: "{count, plural, one {# élément} other {# éléments}}",
    version: "Version {version}",
    projectPage: "Page du projet",
    licenseText: "Texte de la licence",
    noticeText: "Fichier NOTICE",
  },
};
