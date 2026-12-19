import type { CatalogueOf } from "../en";
import type { siteBlogMessages as english } from "../en/site-blog";

/** French text for ../en/site-blog.ts, key for key. */
export const siteBlogMessages: CatalogueOf<typeof english> = {
  SiteBlog: {
    metaTitle: "Blog · Keepall",
    metaDescription: "Des méthodes concrètes pour utiliser Keepall avec vos références de design, vos favoris, vos recherches de projet et vos captures d’écran.",
    shareDescription: "Des façons concrètes de constituer une bibliothèque personnelle que vous réutiliserez.",
    eyebrow: "Blog",
    title: "Tirez parti de vos enregistrements.",
    description: "Enregistrez des références, organisez vos favoris, lisez vos recherches de projet et retrouvez des captures d’écran grâce à leur texte ou à leurs couleurs.",
    postsLabel: "Articles pratiques",
    postMeta: "{category} · {readTime}",
    posts: {
      "design-reference-library": {
        summary: "Gardez la mise en page, l’image ou le petit détail qui a retenu votre attention, avec une note qui explique pourquoi il a sa place dans votre projet.",
        read: "Lire la méthode pour les références",
      },
      "browser-bookmarks": {
        summary: "Importez un export HTML, organisez un dossier utile et ajoutez des notes qui vous aident à retrouver d’anciens liens.",
        read: "Lire la méthode pour les favoris",
      },
      "project-research": {
        summary: "Lisez articles enregistrés, PDF et fichiers Markdown dans une même collection, puis notez les décisions qu’ils vous aident à prendre.",
        read: "Lire la méthode pour la recherche",
      },
      "searchable-screenshots": {
        summary: "Reconnaissez le texte en anglais, extrayez une palette et recherchez les détails dont vous vous souvenez dans une image.",
        read: "Lire la méthode pour les captures d’écran",
      },
      "keepall-vs-raindrop": {
        summary: "Les points forts de Raindrop.io, ce que Keepall fait autrement, le prix de chacun et comment transférer vos favoris Raindrop.io.",
        read: "Lire la comparaison avec Raindrop.io",
      },
      "keepall-vs-mymind": {
        summary: "Tri par IA ou collections à vous, compte synchronisé ou bibliothèque sur votre appareil, et comment transférer vos enregistrements.",
        read: "Lire la comparaison avec mymind",
      },
      "local-first-bookmark-manager": {
        summary: "Ce que vous gagnez et ce que vous perdez quand votre bibliothèque reste dans votre navigateur, et comment la protéger avec des sauvegardes.",
        read: "Lire l’article sur les bibliothèques locales",
      },
      "keepall-vs-are-na": {
        summary: "Canaux publics et connexions ou bibliothèque privée : les points forts d’Are.na, le prix de chacun et comment transférer vos blocs.",
        read: "Lire la comparaison avec Are.na",
      },
      "keepall-vs-eagle": {
        summary: "Un gestionnaire de ressources sur ordinateur ou une bibliothèque dans votre navigateur : formats, plug-ins, outils d’image, prix et comment transférer vos fichiers.",
        read: "Lire la comparaison avec Eagle",
      },
      "keepall-vs-milanote": {
        summary: "Des tableaux à composer et partager, ou une bibliothèque à fouiller : les points forts de Milanote, le prix de chacun et comment transférer votre travail.",
        read: "Lire la comparaison avec Milanote",
      },
    },
    researchThumbnail: "Lecture et recherche",
    toolsThumbnail: "Texte et couleur",
    comparisonThumbnail: "Comparaison",
    localThumbnail: "Sur votre appareil",
    helpTitle: "Vous cherchez une étape précise ?",
    helpBody: "Les <help>guides d’aide</help> expliquent comment enregistrer, importer, utiliser les collections, rechercher et sauvegarder. Commencez par là pour trouver une commande ou vérifier comment quelque chose fonctionne.",
  },
  SiteBlogArticle: {
    navigation: "Navigation de l’article",
    allArticles: "← Tous les articles",
    contents: "Dans cet article",
  },
};
