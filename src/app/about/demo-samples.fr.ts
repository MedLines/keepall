import type { AboutDemoSamples } from "./demo-samples";

/** French samples for ./demo-samples.ts, key for key. */
export const demoSamples: AboutDemoSamples = {
  agentSuggestions: {
    article: { title: "Un coin pour réfléchir", kind: "Article enregistré", alt: "La lumière du soleil sur une chaise et des livres près de la fenêtre" },
    notes: { title: "Notes de lecture", kind: "Image", alt: "Notes de lecture manuscrites" },
    pdf: { title: "field-notes.pdf", kind: "PDF", alt: "Première page d’un PDF de notes de terrain" },
  },
  article: {
    title: "Un coin pour réfléchir",
    summary: "Un livre près de la fenêtre. Le temps de réfléchir.",
    paragraph: "Un livre près de la fenêtre. Un après-midi tranquille. Parfois, un peu d’espace suffit.",
  },
  note: "# Un dimanche sans se presser\n\nPrenez votre **livre préféré**.\n\nGardez l’après-midi libre.",
  importFiles: { PDF: "Notes de terrain", MD: "Liste de lecture", JPG: "Côte" },
  preview: {
    image: { title: "Soir sur la côte", alt: "Une côte paisible au crépuscule" },
    note: { title: "une-petite-pause.md", content: "# Une petite pause\n\nUn livre près de la fenêtre.\n\nGardez l’après-midi libre." },
    books: { description: "Une étagère de livres numériques gratuits pour votre prochain après-midi tranquille.", alt: "Des livres et une chaise près d’une fenêtre ensoleillée" },
    architecture: { title: "Lignes et lumière", alt: "Une étude architecturale d’ombre et de lumière" },
    ideas: { description: "Rassemblez des références et suivez le fil de vos idées.", alt: "Une toile d’idées reliées entre elles" },
  },
  search: {
    query: "projet",
    suggestions: ["référence", "couleurs", "notes"],
    project: { title: "Projet de site web", content: "Rassembler des références de mise en page. Comparer les couleurs et la typographie. Garder des notes à côté de chaque référence." },
    layout: { title: "Référence de mise en page", sourceFileName: "reference-mise-en-page.pdf", noteContent: "Une référence pour le projet de site web.", text: "Suivez un ordre de lecture clair. Laissez de l’espace aux images et gardez le texte dans les marges de la mise en page." },
    colors: { title: "Couleurs à essayer", sourceFileName: "couleurs-projet.txt", noteContent: "Les couleurs du projet de site web.", text: "Papier chaud, anthracite et une touche de rose discrète. Vérifiez la couleur du texte sur chaque fond où il apparaît." },
  },
};
