import type { CatalogueOf } from "../en";
import type { sitePrivacyMessages as english } from "../en/site-privacy";

/** French text for ../en/site-privacy.ts, key for key. */
export const sitePrivacyMessages: CatalogueOf<typeof english> = {
  SitePrivacy: {
    metaTitle: "Confidentialité · Keepall",
    metaDescription: "Comment Keepall stocke votre bibliothèque locale, utilise des services réseau et gère les sauvegardes et le stockage du navigateur.",
    title: "Confidentialité",
    eyebrow: "Vos données",
    description: "Votre bibliothèque se trouve dans votre navigateur. Voici ce qui reste sur cet appareil, ce qui passe par Internet et comment conserver une copie de secours.",
  },
  SiteExtensionPrivacy: {
    metaTitle: "Confidentialité de Keepall Capture · Keepall",
    metaDescription: "Comment l’extension Chrome Keepall Capture traite les liens, notes, images et fichiers locaux enregistrés.",
    homeLabel: "Accueil de Keepall",
    backToLibrary: "Retour à la bibliothèque",
    eyebrow: "Keepall Capture",
    title: "Confidentialité",
    lastUpdated: "Dernière mise à jour : 21 novembre 2026",
    intro: "Cette page concerne l’extension Chrome. Consultez la <privacy>page de confidentialité générale de Keepall</privacy> pour le stockage du navigateur, les requêtes réseau et les sauvegardes.",
  },
};
