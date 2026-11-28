import type { CatalogueOf } from "../en";
import type { siteChangelogMessages as english } from "../en/site-changelog";

/** French text for ../en/site-changelog.ts, key for key. */
export const siteChangelogMessages: CatalogueOf<typeof english> = {
  SiteChangelog: {
    metaTitle: "Journal des modifications · Keepall",
    metaDescription: "Nouvelles fonctionnalités, améliorations utiles et corrections de Keepall, de la lecture hors ligne et des outils d’image aux importations et aux sauvegardes.",
    title: "Journal des modifications",
    eyebrow: "Mises à jour de Keepall",
    description: "Nouvelles fonctionnalités, améliorations utiles et corrections. Voici ce qui a changé dans votre bibliothèque.",
    monthsLabel: "Mois du journal des modifications",
    months: {
      october: "Octobre",
      september: "Septembre",
      august: "Août",
    },
    entryLink: "Lien vers la mise à jour du {date} : {title}",
    latest: "Dernière mise à jour",
    kinds: {
      new: "Nouveautés",
      improved: "Améliorations",
      fixed: "Corrections",
    },
    guidesLabel: "Aide : {title}",
    helpPrompt: "Vous cherchez la marche à suivre ?",
    helpLink: "Explorer les guides d’aide",
  },
};
