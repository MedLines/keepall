import pdfImage from "../../../../public/marketing/app-pdf-reader.webp";
import markdownImage from "../../../../public/marketing/app-markdown-document.webp";
import previewImage from "../../../../public/marketing/app-preview-document.webp";
import searchImage from "../../../../public/marketing/app-search-files.webp";
import noteImage from "../../../../public/help/note-editor.webp";
import type { Guide } from "./guides";

/** The focused guides in French, guide for guide with ./focused-guides.ts. */
export const focusedGuides: Guide[] = [
  {
    slug: "search", category: "Retrouver vos éléments", title: "Rechercher dans votre bibliothèque",
    summary: "Trouvez des mots dans vos notes, vos articles enregistrés, vos documents et le texte reconnu dans vos captures d’écran.", minutes: "3 min de lecture",
    sections: [
      {
        id: "words",
        title: "Rechercher des mots et des expressions",
        paragraphs: [
          "La recherche porte sur les titres, les notes personnelles, les légendes, les adresses sources, les noms de fichiers, les étiquettes et les articles enregistrés. Elle inclut aussi le contenu des documents et le texte reconnu dans les images.",
          "Dans les PDF, la recherche utilise le texte sélectionnable. Les images de pages numérisées et le son des vidéos ne sont pas pris en compte par la recherche.",
          "Chaque mot doit correspondre à l’élément, mais les mots peuvent se trouver dans des champs différents. La recherche ne tient pas compte des majuscules.",
          "Par exemple, recette dîner peut trouver recette dans un titre et dîner dans une note.",
          "Les extraits de résultats indiquent où le mot a été trouvé : dans le contenu d’un fichier, une note personnelle, un article enregistré ou le texte d’une image. Les mots correspondants sont surlignés.",
          "Le tri par pertinence place les correspondances dans le titre avant celles dans l’adresse source.",
        ],
        steps: [
          "Saisissez des mots dans le champ de recherche de la bibliothèque.",
          "Pour une expression exacte, utilisez des guillemets droits, comme \"plan du jardin\".",
          "Pour classer les résultats, sélectionnez Pertinence dans le menu de tri.",
        ],
        visual: { kind: "image", src: searchImage.src, width: searchImage.width, height: searchImage.height, alt: "Des résultats de recherche dans la bibliothèque, avec le contenu de fichiers et le texte reconnu dans une image surlignés", caption: "Les extraits montrent où un mot a été trouvé, y compris à l’intérieur d’un fichier enregistré." },
      },
      {
        id: "scope",
        title: "Vérifier où porte la recherche",
        paragraphs: [
          "La recherche reste dans les filtres actuels de collection, d’étiquette et de type d’élément. Effacer les filtres retire la requête et les filtres de type et d’étiquette. La collection, Non classés, la corbeille ou la vue d’ensemble actuelle sont conservées.",
          "Rechercher dans toute la bibliothèque conserve la requête et retire les limites de collection, de Non classés, d’étiquette et de type. Cette option n’est pas disponible dans la corbeille ni dans les vues d’ensemble des collections et des étiquettes.",
          "Dans Toutes les collections et Toutes les étiquettes, la recherche porte sur les noms. Ouvrir une collection ou une étiquette permet d’y rechercher des éléments. La corbeille a sa propre recherche, et les résultats habituels l’excluent.",
          "Les éléments épinglés restent en premier dans une collection. Effacer une recherche triée par pertinence rétablit le tri du plus récent au plus ancien.",
        ],
        steps: [
          "S’il manque des résultats, vérifiez la collection, l’étiquette et le type d’élément actuels.",
          "Pour inclure d’autres collections ou étiquettes, sélectionnez Rechercher dans toute la bibliothèque si cette option est disponible.",
        ],
        links: [{ label: "Organiser avec les collections et les étiquettes", href: "/help/collections-and-tags" }, { label: "Restaurer un élément depuis la corbeille", href: "/help/collections-and-tags#trash" }],
      },
      {
        id: "colors",
        title: "Rechercher des images par couleur",
        paragraphs: [
          "La recherche par couleur ne trouve que les images dont la palette a été extraite. Les noms de couleurs inconnus ne donnent aucun résultat.",
          "color: est le seul opérateur de requête. OR, les exclusions et la syntaxe type: ne sont pas pris en charge. Tous les termes de la requête doivent correspondre à l’élément.",
        ],
        steps: [
          "Si une image n’a pas de palette, sélectionnez Extraire la palette dans son menu.",
          "Saisissez color:red pour rechercher une famille de couleurs.",
          "Pour des nuances proches d’une couleur hexadécimale, saisissez color:#FF0000.",
          "Pour affiner les résultats, ajoutez des mots, comme color:red ticket.",
        ],
        links: [{ label: "Extraire et copier une palette", href: "/help/images-and-videos#palette" }],
      },
      {
        id: "file-search",
        title: "Rechercher dans le contenu des fichiers",
        paragraphs: [
          "Keepall lit les documents enregistrés localement pendant la recherche. Avec de gros fichiers ou une grande bibliothèque, cela peut prendre plus de temps. La recherche inclut le texte au-delà des aperçus de lecture raccourcis.",
          "Les PDF numérisés doivent avoir une couche de texte sélectionnable pour correspondre. Keepall ne reconnaît pas le texte dans les images des pages de PDF.",
        ],
        steps: [
          "Si une partie du texte des fichiers n’a pas pu être recherchée, sélectionnez Relancer la recherche.",
          "Pour le texte d’une capture d’écran, sélectionnez Extraire le texte sur l’image enregistrée.",
          "Vérifiez le texte reconnu.",
          "Recherchez des mots du résultat vérifié.",
        ],
        links: [{ label: "Lire et rechercher des documents", href: "/help/documents#search-and-backups" }, { label: "Reconnaître le texte des captures d’écran", href: "/help/images-and-videos#image-text" }],
      },
    ], action: { label: "Rechercher dans votre bibliothèque", href: "/" },
  },
  {
    slug: "documents", category: "Lecture", title: "Lire des PDF, du Markdown et des fichiers texte",
    summary: "Ajoutez des fichiers locaux à votre bibliothèque, lisez-les et gardez vos propres notes à côté.", minutes: "4 min de lecture",
    sections: [
      {
        id: "import",
        title: "Importer un document",
        paragraphs: [
          "Les fichiers pris en charge sont les fichiers TXT et Markdown en UTF-8 jusqu’à 10 MiB chacun, et les PDF jusqu’à 50 MiB et 1 000 pages.",
          "Les PDF protégés par un mot de passe doivent être déverrouillés au préalable. Importation groupée accepte plusieurs fichiers ou un dossier.",
          "Le filtre Notes inclut les fichiers TXT et Markdown importés avec les notes indépendantes. Le filtre Documents inclut tous les types de documents importés.",
          "Réessayer les fichiers en échec conserve les fichiers déjà enregistrés.",
        ],
        steps: [
          "Ouvrez Enregistrer un élément.",
          "Sélectionnez Ajouter des fichiers.",
          "Choisissez le document.",
          "Choisissez une collection et des étiquettes si besoin.",
          "Sélectionnez Enregistrer.",
          "Sélectionnez Ouvrir l’élément complet dans le menu de l’élément.",
        ],
        links: [{ label: "Importer plusieurs fichiers ou un dossier", href: "/help/import#images" }],
      },
      {
        id: "pdf",
        title: "Lire un PDF",
        paragraphs: [
          "Pages affiche une page à la fois. Continu affiche tout le document. Page précédente et Page suivante passent d’une page à l’autre.",
          "Le menu de zoom propose Ajuster à la largeur et des valeurs de 75 % à 200 %. Les PDF qui ont une couche de texte permettent de sélectionner le texte.",
          "Les pages numérisées restent consultables. Keepall ne reconnaît pas le texte dans les images des pages de PDF numérisées.",
        ],
        steps: [
          "Sélectionnez Pages ou Continu.",
          "Pour aller à une page, saisissez son numéro dans Page.",
          "Appuyez sur Entrée.",
          "Choisissez un niveau de zoom si besoin.",
        ],
        visual: { kind: "image", src: pdfImage.src, width: pdfImage.width, height: pdfImage.height, alt: "Un PDF enregistré, avec les modes d’affichage par pages et continu, la navigation entre les pages et un menu de zoom", caption: "La navigation entre les pages et le zoom restent au-dessus du PDF enregistré localement." },
      },
      {
        id: "text-and-markdown",
        title: "Lire et modifier des fichiers texte",
        paragraphs: [
          "Les fichiers TXT affichent le texte enregistré. Le Markdown affiche les titres, les listes, les tableaux et le code pris en charge. Le Markdown importé ne charge ni les images distantes ni le HTML intégré.",
          "Enregistrer vos modifications change la copie de Keepall. Le fichier d’origine sur l’appareil reste inchangé.",
          "Les aperçus de lecture s’arrêtent à 200 000 caractères. Télécharger le fichier fournit le fichier enregistré complet, modifications comprises.",
        ],
        steps: [
          "Pour changer le texte enregistré, sélectionnez Modifier.",
          "Modifiez le texte.",
          "Enregistrez les modifications.",
          "Pour garder une copie à part, sélectionnez Télécharger le fichier.",
        ],
        visual: { kind: "image", src: markdownImage.src, width: markdownImage.width, height: markdownImage.height, alt: "Un document Markdown affiché avec des titres, un tableau et du texte mis en forme", caption: "Keepall affiche le Markdown importé avec sa propre mise en page de lecture." },
        links: [{ label: "Écrire une note indépendante avec des images locales", href: "/help/notes" }],
      },
      {
        id: "personal-notes",
        title: "Ajouter une note personnelle à un document",
        paragraphs: [
          "Une note personnelle reste séparée du contenu du document. Elle peut être en texte brut ou en Markdown.",
          "Changer le titre ou la note personnelle d’un PDF ne modifie pas le fichier PDF. Télécharger le fichier fournit une copie du document enregistré.",
        ],
        steps: [
          "Sélectionnez Modifier sur l’élément.",
          "Saisissez une note personnelle.",
          "Enregistrez les modifications.",
        ],
        links: [{ label: "Parcourir les aperçus de documents", href: "/help/preview#content" }],
      },
      {
        id: "search-and-backups",
        title: "Rechercher et sauvegarder des documents",
        paragraphs: [
          "La recherche porte sur les titres, les noms de fichiers, les étiquettes, les notes personnelles et le contenu des fichiers enregistrés. Pour les fichiers TXT et Markdown, elle va au-delà de l’aperçu de lecture raccourci.",
          "Dans les PDF, la recherche utilise le texte sélectionnable. Les pages numérisées doivent avoir une couche de texte pour correspondre.",
          "La lecture, la modification et la recherche des documents se font sur cet appareil. Les sauvegardes Keepall incluent les fichiers des documents et les modifications enregistrées.",
        ],
        steps: [
          "Exportez une sauvegarde avant d’effacer les données du navigateur ou de transférer la bibliothèque.",
        ],
        links: [{ label: "Rechercher dans votre bibliothèque", href: "/help/search" }, { label: "Sauvegarder vos fichiers", href: "/help/storage-and-backups#download" }],
      },
    ], action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "preview", category: "Navigation", title: "Parcourir sans perdre le fil",
    summary: "Parcourez vos éléments dans un aperçu rapide, puis ouvrez l’élément complet quand vous voulez en voir plus.", minutes: "3 min de lecture",
    sections: [
      {
        id: "open",
        title: "Ouvrir l’aperçu rapide",
        paragraphs: [
          "Aperçu parcourt la collection, l’étiquette ou les résultats de recherche actuels. Il commence au dernier élément qui avait le focus, ou au premier résultat.",
          "Récupérer l’aperçu et Actualiser l’aperçu sont des actions différentes. Elles demandent en ligne les métadonnées du lien, comme un titre, une description et une couverture.",
          "Enregistrer pour lire hors ligne et Mettre à jour l’article enregistré enregistrent le texte lisible de l’article. Ce texte apparaît sur la page de l’élément complet.",
        ],
        steps: [
          "Sélectionnez Aperçu, à côté des commandes de vue en grille et en liste.",
          "Pour commencer par un élément précis, sélectionnez Aperçu dans le menu de cet élément.",
        ],
        visual: { kind: "image", src: previewImage.src, width: previewImage.width, height: previewImage.height, alt: "L’aperçu rapide d’un document, avec les commandes pour revenir, avancer et ouvrir l’élément complet, au-dessus de la bibliothèque", caption: "L’aperçu rapide garde les résultats actuels derrière l’élément que vous lisez." },
      },
      {
        id: "keyboard",
        title: "Utiliser l’aperçu au clavier",
        paragraphs: [
          "Retour et Suivant suivent l’ordre actuel des résultats. Espace est le raccourci par défaut d’Aperçu des résultats. Les touches fléchées continuent la navigation tant que l’aperçu reste ouvert.",
          "Maj avec une touche fléchée étend la sélection dans la bibliothèque. Échap ferme l’aperçu et replace le focus sur le dernier élément affiché.",
          "Entrée ouvre la page de l’élément complet. Le titre d’un lien peut plutôt ouvrir le site d’origine.",
          "Vous pouvez modifier Aperçu des résultats dans Paramètres, Général, Raccourcis clavier de l’app. Une nouvelle attribution remplace Espace.",
        ],
        steps: [
          "Dans la bibliothèque, utilisez Tab pour placer le focus sur une carte ou une ligne.",
          "Utilisez les touches fléchées pour passer d’un élément à l’autre.",
          "Appuyez sur Espace, ou sur le raccourci attribué à Aperçu des résultats.",
          "Utilisez Retour, Suivant ou les touches fléchées pour parcourir.",
          "Pour lire l’élément complet, appuyez sur Entrée ou sélectionnez Ouvrir l’élément complet.",
        ],
        links: [{ label: "Lire un article enregistré", href: "/help/saved-articles#read" }],
      },
      {
        id: "content",
        title: "Lire du contenu dans l’aperçu",
        paragraphs: [
          "Les notes et les documents se lisent dans l’aperçu. Les fichiers vidéo locaux ont des commandes de lecture. Les notes des images défilent séparément, sous le média.",
          "Pour les images, Ajuster affiche l’image entière. Défiler affiche une longue capture d’écran à la largeur disponible.",
          "Les commandes de galerie passent d’une image à l’autre dans un même élément. Retour et Suivant passent d’un élément enregistré à l’autre.",
          "L’aperçu d’un lien affiche la couverture, la description, la source et la note personnelle. L’article enregistré se trouve sur la page de l’élément complet.",
        ],
        links: [{ label: "Lire des documents", href: "/help/documents" }, { label: "Lire une vidéo enregistrée", href: "/help/images-and-videos#videos" }],
      },
      {
        id: "list",
        title: "Changer la disposition de la liste",
        paragraphs: [
          "Les vues en grille et en liste affichent les mêmes résultats de recherche et la même collection. Auto adapte le nombre de colonnes de la liste à la largeur disponible.",
        ],
        steps: [
          "Sélectionnez Vue en liste, à côté d’Aperçu.",
          "Ouvrez Colonnes de la liste.",
          "Sélectionnez Auto, 1 colonne, 2 colonnes ou 3 colonnes.",
        ],
      },
    ], action: { label: "Parcourir votre bibliothèque", href: "/" },
  },
  {
    slug: "notes", category: "Écriture", title: "Écrire des notes avec du texte et des images",
    summary: "Gardez une note simple, ou utilisez Markdown pour les titres, les tableaux, le code et les images enregistrées localement.", minutes: "3 min de lecture",
    sections: [
      {
        id: "write",
        title: "Écrire une note",
        paragraphs: [
          "Les notes indépendantes n’ont pas besoin d’un lien ni d’un fichier média. Le titre, la collection et les étiquettes sont facultatifs. Les notes commencent en texte brut.",
          "Markdown active la mise en forme. Aperçu affiche la note mise en forme. Modifier revient à l’écriture.",
        ],
        steps: [
          "Ouvrez Enregistrer un élément.",
          "Saisissez la note.",
          "Ajoutez un titre, une collection ou des étiquettes si besoin.",
          "Pour la mise en forme, activez Markdown.",
          "Sélectionnez Aperçu pour vérifier le résultat.",
          "Sélectionnez Enregistrer avant de fermer l’éditeur.",
          "Pour modifier la note plus tard, sélectionnez Modifier dans le menu de l’élément.",
        ],
        visual: { kind: "image", src: noteImage.src, width: noteImage.width, height: noteImage.height, alt: "L’éditeur de notes, avec les commandes Markdown, de modification et d’aperçu, et une image locale jointe", caption: "L’éditeur vous permet de vérifier la mise en forme et de placer des images entre les paragraphes." },
      },
      {
        id: "format",
        title: "Mettre en forme une note avec Markdown",
        paragraphs: [
          "Markdown prend en charge les titres, les listes, le gras, l’italique, le surlignage, le code en ligne, les blocs de code délimités et les tableaux.",
          "Cochez une case d’une liste sur la page de la note : la note est enregistrée aussitôt. Les modifications apportées au Markdown dans Modifier mettent aussi à jour les cases.",
        ],
        steps: [
          "Pour un titre, commencez la ligne par # suivi d’une espace.",
          "Pour un élément de liste, commencez la ligne par - suivi d’une espace.",
          "Pour une liste numérotée, commencez la ligne par un nombre suivi d’un point et d’une espace.",
          "Pour du gras, utilisez **texte**.",
          "Pour de l’italique, utilisez *texte*.",
          "Pour surligner du texte avec la couleur d’accentuation de Keepall, utilisez ==texte==.",
          "Pour du code en ligne, entourez le texte d’accents graves.",
          "Sélectionnez Aperçu pour vérifier la mise en forme.",
          "Enregistrez les modifications.",
        ],
      },
      {
        id: "images",
        title: "Ajouter une image à une note",
        paragraphs: [
          "Les images jointes locales sont disponibles pour les notes indépendantes. L’éditeur liste les pièces jointes sous ses commandes.",
          "Keepall stocke les images jointes localement et les inclut dans les sauvegardes. Le Markdown importé ne charge pas les liens vers des images distantes.",
        ],
        steps: [
          "Ouvrez la note indépendante avec Modifier.",
          "Placez le curseur à l’endroit où l’image doit apparaître.",
          "Sélectionnez Ajouter une image au curseur.",
          "Choisissez une image sur l’appareil.",
          "Pour retirer une pièce jointe, sélectionnez Retirer à côté.",
          "Enregistrez les modifications.",
        ],
        links: [{ label: "Fichiers image pris en charge et limites", href: "/help/images-and-videos#images" }, { label: "Lire des fichiers Markdown importés", href: "/help/documents#text-and-markdown" }],
      },
      {
        id: "personal-notes",
        title: "Ajouter une note personnelle à un autre élément",
        paragraphs: [
          "Les liens, les images, les vidéos et les documents peuvent avoir une note personnelle, en texte brut ou en Markdown.",
          "La note reste séparée du contenu de l’article ou du document. La recherche inclut le texte de la note. Les images jointes locales ne sont disponibles que dans les notes indépendantes.",
        ],
        steps: [
          "Sélectionnez Modifier dans le menu de l’élément.",
          "Indiquez pourquoi vous avez enregistré l’élément ou ce dont vous devez vous souvenir.",
          "Enregistrez les modifications.",
        ],
        links: [{ label: "Rechercher dans vos notes", href: "/help/search" }],
      },
    ], action: { label: "Écrire une note", href: "/" },
  },
];
