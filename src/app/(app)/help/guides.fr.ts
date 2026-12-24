import savePanelImage from "../../../../public/help/save-panel.webp";
import libraryImage from "../../../../public/marketing/app-library.webp";
import capturePagePoster from "../../../../public/marketing/capture-page-poster.webp";
import captureTextPoster from "../../../../public/marketing/capture-text-poster.webp";
import captureNotesPoster from "../../../../public/marketing/capture-notes-poster.webp";
import captureOrganizePoster from "../../../../public/marketing/capture-organize-poster.webp";
import collectionImage from "../../../../public/marketing/app-collection.webp";
import collectionsOverviewImage from "../../../../public/marketing/app-collections-overview.webp";
import tagsImage from "../../../../public/marketing/app-tags.webp";
import tagsOverviewImage from "../../../../public/marketing/app-tags-overview.webp";
import captureImagePoster from "../../../../public/marketing/capture-image-poster.webp";
import backupSettingsImage from "../../../../public/help/backup-settings.webp";
import bookmarkImportImage from "../../../../public/help/bookmark-import.webp";
import bulkImportImage from "../../../../public/help/bulk-import.webp";
import storageSettingsImage from "../../../../public/help/storage-settings.webp";
import articleImage from "../../../../public/marketing/app-article-reader.webp";
import imageToolsImage from "../../../../public/marketing/app-image-tools.webp";
import videoImage from "../../../../public/marketing/app-video-detail.webp";
import { CHROME_EXTENSION_URL, type Guide } from "./guides";
import { focusedGuides } from "./focused-guides.fr";
import { agentsGuide } from "./agents-guide.fr";

/**
 * The help guides in French, guide for guide with ./guides.ts. App labels match the French interface
 * (src/i18n/messages/fr.ts); Keepall Capture is English-only, so its labels stay in English, in « ».
 */
export const guides: Guide[] = [
  {
    slug: "getting-started", category: "Les bases", title: "Créer votre bibliothèque",
    summary: "Enregistrez votre premier lien, note, image, vidéo ou document. Aucun compte n’est nécessaire.", minutes: "2 min de lecture",
    sections: [
      {
        id: "first-save",
        title: "Enregistrer un lien",
        paragraphs: [
          "Enregistrez une page que vous voulez relire plus tard.",
          "Par défaut, le raccourci clavier d’Enregistrer un élément est Alt + K sous Windows ou Linux, ou Option + K sur Mac. Vous pouvez le modifier dans Paramètres, Général, Raccourcis clavier de l’app.",
        ],
        steps: [
          "Copiez l’adresse de la page.",
          "Ouvrez votre bibliothèque Keepall.",
          "Sélectionnez Enregistrer un élément.",
          "Collez l’adresse.",
          "Ajoutez une note, une collection ou des étiquettes si besoin.",
          "Sélectionnez Enregistrer.",
          "Pour changer le titre plus tard, sélectionnez Modifier dans le menu de l’élément.",
        ],
        visual: { kind: "image", src: savePanelImage.src, width: 960, height: 2200, alt: "Le panneau d’enregistrement de Keepall, avec ses champs pour un lien, une note et des médias", caption: "Choisissez Enregistrer un élément pour ouvrir ce panneau.", portrait: true },
        note: "Les nouveaux liens arrivent dans Non classés, sauf si vous choisissez une collection. Keepall demande un aperçu du lien quand vous êtes en ligne. Si l’aperçu échoue, le lien reste enregistré.",
      },
      {
        id: "more-than-links",
        title: "Enregistrer des notes et des fichiers",
        paragraphs: [
          "Enregistrer un élément accepte aussi les notes, les images collées et les fichiers de votre appareil. Les documents pris en charge sont les fichiers PDF, Markdown et texte.",
          "Les notes commencent en texte brut. Markdown ajoute des titres, des listes et d’autres mises en forme. Chaque élément enregistré peut aussi avoir sa propre note personnelle.",
        ],
        links: [{ label: "Écrire une note mise en forme", href: "/help/notes" }, { label: "Lire des documents", href: "/help/documents" }, { label: "Voir les images et vidéos prises en charge", href: "/help/images-and-videos" }],
      },
      {
        id: "find-it",
        title: "Retrouver un élément enregistré",
        paragraphs: [
          "La recherche trouve les mots dans vos éléments enregistrés. Les collections, les étiquettes et les types d’élément limitent les résultats. Les vues en grille et en liste présentent les mêmes résultats de deux façons.",
          "Le titre d’un lien peut ouvrir le site d’origine. Ouvrir l’élément complet affiche les détails et l’article enregistrés. Placer dans la corbeille garde un élément jusqu’à ce que vous le supprimiez définitivement.",
        ],
        steps: [
          "Pour parcourir un élément sans quitter les résultats, sélectionnez Aperçu.",
          "Pour lire les détails enregistrés, sélectionnez Ouvrir l’élément complet dans le menu de l’élément.",
        ],
        visual: { kind: "video", src: "/marketing/library-demo", poster: libraryImage.src, caption: "Passez de la vue en grille à la vue en liste de la bibliothèque." },
        links: [{ label: "Parcourir avec l’aperçu rapide", href: "/help/preview" }, { label: "Rechercher dans votre bibliothèque", href: "/help/search" }, { label: "Découvrir les collections et les étiquettes", href: "/help/collections-and-tags" }],
      },
      {
        id: "save-from-browser",
        title: "Enregistrer depuis Chrome",
        paragraphs: [
          "Keepall Capture enregistre des pages depuis Chrome sur un ordinateur. Installer Keepall ajoute une icône d’app pour la bibliothèque. Les deux sont facultatifs.",
        ],
        links: [{ label: "Configurer l’extension Chrome", href: "/help/chrome-capture" }, { label: "Installer Keepall sur votre appareil", href: "/help/install-keepall" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "saved-articles", category: "Capture", title: "Enregistrer des articles pour les lire hors ligne",
    summary: "Gardez le texte lisible d’un site à côté de vos notes personnelles.", minutes: "2 min de lecture",
    sections: [
      {
        id: "capture",
        title: "Enregistrer un article",
        paragraphs: [
          "Keepall enregistre les titres, les paragraphes, les listes, les citations, le code et les liens. Il enregistre aussi le titre, l’URL source et la date de capture.",
          "Quand ils sont disponibles, l’auteur, la date de publication et le nom du site sont aussi enregistrés. Votre note personnelle reste à part.",
          "Enregistrer pour lire hors ligne envoie l’URL au serveur de Keepall. Le serveur demande la page publique. La requête n’inclut ni vos notes personnelles, ni vos étiquettes, ni vos collections.",
          "La capture nécessite une connexion Internet. Lire un article enregistré ne contacte pas de nouveau le site d’origine.",
        ],
        steps: [
          "Enregistrez le site comme lien.",
          "Sélectionnez Ouvrir l’élément complet dans le menu de l’élément.",
          "Sélectionnez Enregistrer pour lire hors ligne.",
        ],
      },
      {
        id: "read",
        title: "Lire et rechercher un article",
        paragraphs: [
          "La lecture hors ligne nécessite l’app en cache et les données enregistrées dans le même navigateur. La recherche trouve le texte, les titres et les auteurs des articles.",
          "Mettre à jour l’article enregistré remplace la copie enregistrée par une nouvelle capture. Cela ajoute aussi la structure aux anciens enregistrements en texte seul.",
          "Changer l’URL d’un lien supprime son ancien article. Changer son titre ou sa note personnelle conserve l’article. Ouvrir l’original nécessite en général une connexion Internet.",
        ],
        steps: [
          "Sélectionnez Ouvrir l’élément complet dans le menu du lien.",
        ],
        visual: { kind: "image", src: articleImage.src, width: articleImage.width, height: articleImage.height, alt: "Un article enregistré complet, avec des titres et un texte lisibles et des images intégrées enregistrées localement", caption: "Ouvrir l’élément complet affiche l’article enregistré à côté de votre note personnelle." },
      },
      {
        id: "limits",
        title: "Limites de la capture",
        paragraphs: [
          "Certains sites exigent une connexion à un compte, bloquent les requêtes ou chargent leur texte avec des scripts. Keepall ne se connecte pas aux sites et n’exécute pas leurs scripts.",
          "Les articles enregistrés utilisent la mise en page de lecture de Keepall. Ils peuvent contenir des blocs de code, des légendes et jusqu’à 16 images intégrées, stockées sur cet appareil.",
          "Une image qui ne se télécharge pas laisse un espace réservé. Une couverture locale existante reste disponible. La capture n’inclut pas la mise en forme du site, les vidéos ni les éléments interactifs.",
          "Si la capture échoue, le lien, la note et tout article précédent sont conservés. Les très grandes pages peuvent dépasser les limites de capture.",
        ],
        steps: [
          "Quand la connexion ou le site fonctionne mieux, sélectionnez Réessayer d’enregistrer l’article.",
          "Si la capture échoue encore, ouvrez le site d’origine ou importez une copie en TXT, Markdown ou PDF.",
        ],
      },
      {
        id: "backup",
        title: "Sauvegarder les articles",
        paragraphs: [
          "Les sauvegardes Keepall incluent le texte, les métadonnées et les images des articles enregistrés, avec le lien et la note personnelle.",
        ],
        steps: [
          "Exportez une sauvegarde avant d’effacer les données du site ou de changer de navigateur.",
        ],
        links: [{ label: "Ouvrir les paramètres de sauvegarde", href: "/settings#backup-heading" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "chrome-capture", category: "Capture", title: "Enregistrer depuis Chrome",
    summary: "Ajoutez l’extension, puis gardez des pages, des liens, des images, des passages et des fichiers locaux sans quitter le site.", minutes: "5 min de lecture",
    sections: [
      {
        id: "install",
        title: "Ajouter Keepall Capture à Chrome",
        paragraphs: [
          "Keepall Capture fonctionne dans Chrome sur un ordinateur. Elle enregistre sans qu’un onglet Keepall soit ouvert. Son interface est en anglais.",
        ],
        steps: [
          "Ouvrez le lien vers le Chrome Web Store ci-dessous.",
          "Sélectionnez Ajouter à Chrome.",
          "Lisez le message sur les autorisations.",
          "Confirmez l’installation.",
          "Ouvrez le menu Extensions de Chrome.",
          "Épinglez Keepall Capture.",
        ],
        note: "Les actions du clic droit et les outils de la confirmation d’enregistrement nécessitent Keepall Capture 0.2.0 ou une version ultérieure. La page Gérer les extensions de Chrome indique la version installée et les mises à jour disponibles.",
        links: [{ label: "Ajouter Keepall Capture à Chrome", href: CHROME_EXTENSION_URL }],
      },
      {
        id: "save-page",
        title: "Enregistrer une page",
        paragraphs: [
          "Les nouveaux liens arrivent dans Non classés. Enregistrer de nouveau un lien existant conserve sa collection et ses étiquettes.",
          "Les pages des paramètres de Chrome et les autres pages protégées du navigateur ne peuvent pas être enregistrées avec l’extension.",
        ],
        steps: [
          "Ouvrez le site.",
          "Sélectionnez l’icône Keepall dans la barre d’outils de Chrome.",
          "Attendez la confirmation d’enregistrement.",
          "Ouvrez Keepall dans le même profil Chrome.",
        ],
        visual: { kind: "video", src: "/marketing/capture-page-demo", poster: capturePagePoster.src, caption: "Cliquez sur l’icône de l’extension, puis attendez la confirmation d’enregistrement." },
      },
      {
        id: "right-click",
        title: "Enregistrer un lien, une image ou du texte sélectionné",
        paragraphs: [
          "« Enregistrer dans Keepall » utilise le contenu sous le pointeur. Un lien enregistre sa destination. Une image enregistre son fichier et son adresse source.",
          "Le texte sélectionné devient une note sur le lien source. Chrome peut demander l’accès au site avant de télécharger une image.",
        ],
        steps: [
          "Pour un lien ou une image, faites un clic droit dessus.",
          "Pour du texte, sélectionnez le passage avant de faire un clic droit.",
          "Sélectionnez « Enregistrer dans Keepall ».",
          "Attendez la confirmation d’enregistrement.",
        ],
        visual: { kind: "video", src: "/marketing/capture-text-demo", poster: captureTextPoster.src, caption: "Sélectionnez du texte, faites un clic droit et choisissez « Enregistrer dans Keepall »." },
        note: "Si le lien source existe déjà, le texte sélectionné s’ajoute à sa note. Un passage complet identique n’est pas ajouté deux fois. Une image avec un lien est enregistrée comme image.",
      },
      {
        id: "add-details",
        title: "Ajouter des détails avant d’enregistrer",
        paragraphs: [
          "Le panneau d’enregistrement accepte un titre, une note personnelle, une collection et des étiquettes. Les notes peuvent être en texte brut ou en Markdown.",
          "« Parcourir toutes les collections » et « Parcourir toutes les étiquettes » cherchent dans la liste complète. Le panneau peut aussi créer des collections et des étiquettes. Pour un lien existant, « Enregistrer » met à jour ses détails.",
          "Fermer le panneau conserve son brouillon dans cet onglet. « Abandonner le brouillon » le supprime. Recharger la page ou fermer l’onglet le supprime aussi.",
          "Les notes avec des images jointes locales nécessitent l’éditeur de Keepall.",
        ],
        steps: [
          "Appuyez sur Alt + K sous Windows ou Linux, ou sur Option + K sur Mac.",
          "Changez le titre ou la note si besoin.",
          "Pour une note mise en forme, activez Markdown.",
          "Choisissez une collection ou des étiquettes si besoin.",
          "Sélectionnez « Enregistrer ».",
          "Attendez la confirmation d’enregistrement.",
        ],
        visual: { kind: "video", src: "/marketing/capture-notes-demo", poster: captureNotesPoster.src, caption: "Ouvrez le panneau d’enregistrement de l’extension avec Alt + K pour ajouter une note." },
      },
      {
        id: "local-files",
        title: "Enregistrer des fichiers de votre ordinateur",
        paragraphs: [
          "« Ajouter des fichiers » permet de choisir des images, des vidéos MP4 ou WebM, des PDF, du texte et du Markdown. Ils sont enregistrés comme éléments distincts de la bibliothèque, et non comme pièces jointes de la page actuelle.",
          "Vous pouvez coller une image dans le panneau. Des fichiers de types différents sont enregistrés séparément. La progression indique quels fichiers sont enregistrés, avec des options pour réessayer et annuler.",
          "« Importation groupée » ouvre la fenêtre d’importation de Keepall et conserve le brouillon de l’extension.",
        ],
        steps: [
          "Appuyez sur Alt + K sous Windows ou Linux, ou sur Option + K sur Mac.",
          "Sélectionnez « Ajouter des fichiers », ou collez une image.",
          "Vérifiez les fichiers.",
          "Sélectionnez « Enregistrer ».",
        ],
        note: "Le téléchargement de fichiers PDF ou vidéo par clic droit n’est pas pris en charge. Utilisez « Ajouter des fichiers » pour les documents et vidéos locaux.",
      },
      {
        id: "after-saving",
        title: "Ouvrir, organiser ou annuler un enregistrement",
        paragraphs: [
          "La confirmation d’enregistrement propose les actions « Ouvrir dans Keepall » et « Organiser ». « Organiser » attribue une collection.",
          "« Annuler » apparaît brièvement pour un nouvel élément. Ce bouton ne peut pas retirer un élément que vous avez modifié, organisé ou épinglé depuis.",
        ],
        steps: [
          "Pour retirer un élément une fois la confirmation fermée, sélectionnez Placer dans la corbeille dans Keepall.",
        ],
        visual: { kind: "video", src: "/marketing/capture-organize-demo", poster: captureOrganizePoster.src, caption: "Choisissez « Organiser » dans la confirmation d’enregistrement pour choisir une collection." },
      },
      {
        id: "image-access",
        title: "Autoriser le téléchargement des images",
        paragraphs: [
          "Une image peut venir d’un autre site que sa page. Chrome peut demander l’accès au site qui héberge cette image avant que Keepall la télécharge.",
          "L’accès à un seul site est le choix recommandé. La section « Accès aux images » des options propose aussi un accès facultatif à tous les sites.",
          "Le message d’autorisation de Chrome décrit l’accès accordé. La section « Accès aux images » renvoie vers les réglages de Chrome pour modifier cet accès.",
          "Les images prises en charge sont aux formats PNG, JPEG, GIF, WebP et AVIF, jusqu’à 20 MiB chacune. Un site peut tout de même bloquer un téléchargement.",
        ],
        steps: [
          "Si Chrome demande l’accès, lisez l’adresse du site et le message d’autorisation.",
          "Pour télécharger l’image, sélectionnez Autoriser.",
          "Pour gérer l’accès aux images, faites un clic droit sur l’icône Keepall de la barre d’outils.",
          "Sélectionnez « Options ».",
          "Sélectionnez « Accès aux images ».",
        ],
        images: [
          { src: "/help/permission-one-website.png", width: 669, height: 318, alt: "Chrome demande l’autorisation de lire et modifier les données sur pbs.twimg.com, avec des boutons pour autoriser ou refuser.", caption: "Recommandé : autorisez le site qui héberge l’image. L’adresse du site dépend de l’image que vous enregistrez." },
          { src: "/help/permission-all-websites.png", width: 672, height: 306, alt: "Chrome demande l’autorisation de lire et modifier les données sur tous les sites, avec des boutons pour autoriser ou refuser.", caption: "Facultatif : l’accès à tous les sites. Cette autorisation plus large est disponible dans les options ; elle n’est pas nécessaire pour commencer à utiliser Keepall." },
        ],
        links: [{ label: "Lire les détails de confidentialité de l’extension", href: "/extension-privacy" }],
      },
      {
        id: "find-saves",
        title: "Retrouver les enregistrements de l’extension",
        paragraphs: [
          "L’extension enregistre normalement sur www.keepall.app, dans le même profil Chrome. Des profils comme Personnel et Travail ont des bibliothèques distinctes.",
          "Faites un clic droit sur l’icône de l’extension et choisissez « Ouvrir la bibliothèque Keepall ». Cela affiche un onglet de la bibliothèque déjà ouvert, ou en ouvre un nouveau.",
          "Le bouton « Vérifier la connexion » contrôle que l’extension peut joindre la bibliothèque choisie. Il ne synchronise pas les bibliothèques.",
        ],
        steps: [
          "Pour ouvrir la bibliothèque sans capturer la page, faites un clic droit sur l’icône de l’extension.",
          "Sélectionnez « Ouvrir la bibliothèque Keepall ».",
          "Ouvrez Keepall dans le profil Chrome utilisé pour l’enregistrement.",
          "Pour vérifier la destination, faites un clic droit sur l’icône de l’extension.",
          "Sélectionnez « Options ».",
          "Sélectionnez « Général ».",
          "Sélectionnez « Vérifier la connexion ».",
        ],
      },
      {
        id: "troubleshooting",
        title: "Résoudre un échec d’enregistrement ou de raccourci",
        paragraphs: [
          "Une autre extension peut utiliser le même raccourci clavier. Chrome gère les raccourcis des extensions séparément de ceux de l’app.",
          "Un élément manquant peut se trouver à une autre adresse de bibliothèque ou dans un autre profil Chrome. Les nouveaux liens arrivent normalement dans Non classés.",
          "Le téléchargement d’une image nécessite la bonne autorisation pour le site, et un fichier pris en charge qui respecte la limite de taille.",
        ],
        steps: [
          "Si le raccourci clavier ne fonctionne pas, ouvrez « Options ».",
          "Sélectionnez « Enregistrement ».",
          "Sélectionnez « Modifier le raccourci ».",
          "Attribuez un raccourci disponible dans Chrome.",
          "Si l’enregistrement échoue, ouvrez Keepall en étant en ligne.",
          "Dans les options de l’extension, sélectionnez « Général ».",
          "Sélectionnez « Vérifier la connexion ».",
          "Si « Rétablir l’accès à la bibliothèque » apparaît, sélectionnez-le.",
          "Relancez l’enregistrement.",
        ],
        links: [{ label: "Obtenir de l’aide pour un problème", href: "/contact" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "install-keepall", category: "Installation", title: "Ouvrir Keepall comme une app",
    summary: "Ajoutez Keepall à votre ordinateur ou à votre téléphone, et ouvrez votre bibliothèque depuis sa propre icône.", minutes: "2 min de lecture",
    sections: [
      {
        id: "choose",
        title: "Choisir l’app ou l’extension",
        paragraphs: [
          "Installer Keepall ajoute une icône pour la bibliothèque. Keepall Capture est une extension Chrome distincte, qui enregistre du contenu depuis les sites sur un ordinateur.",
          "Vous pouvez utiliser l’app, l’extension, les deux, ou seulement le site.",
        ],
        links: [{ label: "Vous cherchez l’extension Chrome ?", href: "/help/chrome-capture#install" }],
      },
      {
        id: "computer",
        title: "Installer avec Chrome sur un ordinateur",
        paragraphs: [
          "Si l’icône d’installation n’apparaît pas, le menu de Chrome propose Caster, enregistrer et partager, puis Installer la page en tant qu’application.",
        ],
        steps: [
          "Ouvrez www.keepall.app dans le profil Chrome utilisé pour la bibliothèque.",
          "Sélectionnez l’icône d’installation dans la barre d’adresse, ou Installer la page en tant qu’application dans le menu.",
          "Confirmez l’installation.",
          "Ouvrez Keepall depuis sa nouvelle icône.",
        ],
        visual: { kind: "install", platform: "computer" },
        links: [{ label: "Le guide d’installation de Chrome sur ordinateur", href: "https://support.google.com/chrome/answer/9658361?hl=fr&co=GENIE.Platform%3DDesktop" }],
      },
      {
        id: "android",
        title: "Installer avec Chrome sur Android",
        paragraphs: [
          "Les libellés du menu dépendent de la version de Chrome. Vous pouvez aussi trouver Ajouter à l’écran d’accueil ou Installer l’application.",
        ],
        steps: [
          "Ouvrez www.keepall.app dans Chrome.",
          "Ouvrez le menu de Chrome.",
          "Sélectionnez Installer et créer un raccourci.",
          "Sélectionnez Installer.",
          "Suivez les instructions d’installation.",
          "Ouvrez Keepall depuis sa nouvelle icône.",
        ],
        visual: { kind: "install", platform: "android" },
        links: [{ label: "Le guide d’installation de Chrome sur Android", href: "https://support.google.com/chrome/answer/9658361?hl=fr&co=GENIE.Platform%3DAndroid" }],
      },
      {
        id: "iphone",
        title: "Installer avec Safari sur iPhone ou iPad",
        paragraphs: [
          "L’app de l’écran d’accueil a une bibliothèque distincte de celle de Safari. L’installation ne copie pas vos éléments existants.",
          "Pour vos éléments existants, exportez une sauvegarde depuis Safari afin de transférer la bibliothèque vers l’app de l’écran d’accueil.",
        ],
        steps: [
          "Avant d’enregistrer des éléments, ouvrez www.keepall.app dans Safari.",
          "Ouvrez Partager depuis la barre d’outils ou le menu de la page.",
          "Sélectionnez Sur l’écran d’accueil.",
          "Si Ouvrir en tant qu’app web apparaît, activez cette option.",
          "Sélectionnez Ajouter.",
          "Ouvrez Keepall depuis son icône sur l’écran d’accueil.",
        ],
        visual: { kind: "install", platform: "iphone" },
        links: [{ label: "Le guide d’Apple sur l’écran d’accueil", href: "https://support.apple.com/fr-fr/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios" }],
      },
      {
        id: "existing-library",
        title: "Transférer une bibliothèque existante",
        paragraphs: [
          "Chaque navigateur, profil, appareil ou adresse de site a sa propre bibliothèque. Sur iPhone et iPad, l’app de l’écran d’accueil a aussi un stockage distinct de celui de Safari.",
          "L’installation ne synchronise pas les bibliothèques. L’importation d’une sauvegarde transfère une copie, une seule fois.",
        ],
        steps: [
          "Avant de changer, exportez une sauvegarde depuis la bibliothèque qui contient vos éléments.",
          "Si la nouvelle app a une bibliothèque vide, importez cette sauvegarde.",
          "Vérifiez les éléments importés avant de supprimer la copie d’origine.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Sauvegarder et déplacer votre bibliothèque", href: "/help/storage-and-backups" }, { label: "Voir ce qui fonctionne hors ligne", href: "/help/offline" }],
      },
    ],
    action: { label: "Ouvrir Keepall", href: "/" },
  },
  {
    slug: "collections-and-tags", category: "Organisation", title: "Organiser avec les collections et les étiquettes",
    summary: "Regroupez vos éléments avec des collections et des étiquettes. Épinglez des éléments et restaurez-les depuis la corbeille.", minutes: "3 min de lecture",
    sections: [
      {
        id: "collections",
        title: "Attribuer une collection",
        paragraphs: [
          "Une collection regroupe des éléments liés, comme des recettes ou les recherches d’un projet. Les éléments sans collection apparaissent dans Non classés et y restent jusqu’à ce que vous les organisiez.",
          "Vous pouvez attribuer une collection au moment de l’enregistrement ou plus tard. Faire glisser des éléments de la bibliothèque sur une collection de la barre latérale les déplace aussi.",
        ],
        steps: [
          "Dans Enregistrer un élément, saisissez un nom dans Collection.",
          "Sélectionnez Créer une collection.",
          "Sélectionnez Enregistrer.",
        ],
        visual: { kind: "video", src: "/marketing/collections-demo", poster: collectionImage.src, caption: "Choisissez une collection dans la barre latérale pour voir ses éléments." },
      },
      {
        id: "overviews",
        title: "Parcourir les collections",
        paragraphs: [
          "Toutes les collections affiche un aperçu de chaque dossier. Sa recherche porte sur les noms des collections. Les vues en grille et en liste changent la présentation des dossiers.",
          "Vous pouvez sélectionner plusieurs collections pour les supprimer ensemble. La confirmation indique ce que deviennent leurs éléments et où ils iront.",
        ],
        steps: [
          "Sélectionnez Toutes les collections dans la barre latérale.",
          "Ouvrez un dossier pour voir ses éléments.",
          "Avant de supprimer des collections, vérifiez la confirmation et les options de destination.",
        ],
        visual: { kind: "image", src: collectionsOverviewImage.src, width: 2880, height: 1720, alt: "La vue d’ensemble des collections de Keepall, avec un aperçu visuel de chaque dossier", caption: "Toutes les collections affiche un aperçu de chaque dossier. Ouvrez un dossier pour voir ses éléments." },
      },
      {
        id: "unsorted-review",
        title: "Examiner « Non classés »",
        paragraphs: [
          "Examiner « Non classés » inclut tous les éléments sans collection. La recherche et les filtres de type de la bibliothèque ne limitent pas cet examen.",
          "Appliquer les modifications enregistre la collection et passe à l’élément suivant. Les étiquettes s’appliquent immédiatement et ne retirent pas l’élément de Non classés.",
          "Retour et Suivant permettent de parcourir les éléments sans attribuer de collection. Supprimer ouvre une confirmation pour placer l’élément dans la corbeille, puis passe au suivant une fois confirmé.",
          "Annuler revient sur la dernière modification de collection, d’étiquette ou de corbeille, et retourne à cet élément. Retour et Suivant n’ajoutent rien à annuler.",
          "Annuler reste disponible jusqu’à la fermeture de l’examen, même après le dernier élément. Tab passe d’une commande à l’autre. Échap ferme l’examen.",
        ],
        steps: [
          "Ouvrez Non classés.",
          "Sélectionnez Examiner « Non classés ».",
          "Choisissez ou créez une collection.",
          "Sélectionnez Appliquer les modifications.",
        ],
      },
      {
        id: "tags",
        title: "Ajouter des étiquettes",
        paragraphs: [
          "Les étiquettes peuvent relier des éléments de collections différentes. Un élément peut avoir plusieurs étiquettes. Vous pouvez créer des étiquettes en enregistrant ou en organisant un élément.",
        ],
        steps: [
          "Ouvrez le menu de l’élément.",
          "Sélectionnez Étiquettes.",
          "Trouvez ou créez une étiquette.",
          "Ajoutez ou retirez l’étiquette selon vos besoins.",
          "Pour voir les éléments correspondants, sélectionnez l’étiquette dans la barre latérale.",
        ],
        visual: { kind: "video", src: "/marketing/tags-demo", poster: tagsImage.src, caption: "Ajoutez une étiquette depuis le menu d’un élément, puis filtrez la bibliothèque avec cette étiquette." },
      },
      {
        id: "tag-overview",
        title: "Parcourir les étiquettes",
        paragraphs: [
          "Toutes les étiquettes affiche des aperçus et le nombre d’éléments. Sa recherche porte sur les noms des étiquettes. Les vues en grille et en liste changent la présentation des étiquettes.",
          "Supprimer une étiquette la retire des éléments. Les éléments eux-mêmes ne sont pas supprimés.",
        ],
        steps: [
          "Sélectionnez Toutes les étiquettes dans la barre latérale.",
          "Sélectionnez une étiquette pour voir les éléments correspondants.",
        ],
        visual: { kind: "image", src: tagsOverviewImage.src, width: 2880, height: 1720, alt: "La vue d’ensemble des étiquettes de Keepall, avec des aperçus et le nombre d’éléments pour favorites, inspiration et someday", caption: "Toutes les étiquettes affiche chaque étiquette avec un aperçu et son nombre d’éléments." },
      },
      {
        id: "app-shortcuts",
        title: "Modifier les raccourcis clavier de l’app",
        paragraphs: [
          "Par défaut, Alt + K lance Enregistrer un élément et Alt + G lance Basculer grille / liste. Sur Mac, utilisez Option au lieu d’Alt.",
          "Par défaut, Activer la recherche utilise / et Aperçu des résultats utilise Espace. Les touches attribuées apparaissent à côté des actions ou dans les infobulles.",
          "Un raccourci peut utiliser une lettre, un chiffre, un signe de ponctuation ou une touche de fonction. Les touches de modification facultatives sont Ctrl, Maj, Alt, Cmd et Windows.",
          "La touche / peut venir du clavier principal ou du pavé numérique. Keepall refuse les attributions en double. Les navigateurs et les systèmes d’exploitation peuvent réserver certains raccourcis.",
          "Dans la fenêtre de saisie du raccourci, Échap annule, Tab déplace le focus et Entrée confirme. Annuler abandonne aussi la modification. Rétablir les valeurs par défaut rétablit toutes les attributions d’origine.",
          "Les raccourcis de l’app sont suspendus dans les champs de saisie, les éditeurs et les boîtes de dialogue. Les préférences restent sur cet appareil et dans les sauvegardes. Remplacer la bibliothèque rétablit les attributions de la sauvegarde. Fusionner conserve les attributions actuelles.",
          "L’extension Chrome a ses propres réglages de raccourcis.",
        ],
        steps: [
          "Ouvrez Paramètres.",
          "Sélectionnez Général.",
          "Trouvez Raccourcis clavier de l’app.",
          "Sélectionnez Modifier à côté de l’action.",
          "Appuyez sur les touches du raccourci ensemble, ou sélectionnez Utiliser la valeur par défaut.",
          "Vérifiez le raccourci affiché.",
          "Sélectionnez Confirmer le raccourci clavier.",
        ],
        links: [{ label: "Paramètres des raccourcis clavier de l’app", href: "/settings#keyboard-shortcuts-heading" }],
      },
      {
        id: "pins",
        title: "Épingler des éléments et des collections",
        paragraphs: [
          "Les collections épinglées apparaissent dans la barre latérale, dans un ordre que vous pouvez modifier. Les éléments épinglés apparaissent en premier dans leur collection.",
          "Les commandes de sélection permettent de déplacer plusieurs éléments, de changer leurs étiquettes ou de les placer dans la corbeille.",
        ],
        steps: [
          "Avant de placer les éléments sélectionnés dans la corbeille, vérifiez la confirmation.",
        ],
      },
      {
        id: "search",
        title: "Rechercher des éléments enregistrés",
        paragraphs: [
          "La recherche dans la bibliothèque porte sur les titres, les notes, les étiquettes, les articles enregistrés, le contenu des documents et le texte reconnu dans les images.",
          "La collection, l’étiquette et le type d’élément actuels limitent la recherche. Dans Toutes les collections et Toutes les étiquettes, la recherche porte sur les noms plutôt que sur le contenu des éléments.",
        ],
        links: [{ label: "Suivre le guide de la recherche", href: "/help/search" }],
      },
      {
        id: "trash",
        title: "Restaurer des éléments depuis la corbeille",
        paragraphs: [
          "Placer dans la corbeille demande une confirmation. L’élément disparaît alors des résultats habituels de la bibliothèque. Annuler le restaure après le déplacement.",
          "La corbeille a sa propre recherche. Restaurer la sélection restaure plusieurs éléments sélectionnés à la fois.",
          "Supprimer définitivement efface un élément après confirmation. Vider la corbeille efface tous les éléments de la corbeille après confirmation. Pour les récupérer ensuite, il faut une sauvegarde qui les contient.",
        ],
        steps: [
          "Ouvrez Corbeille dans la barre latérale.",
          "Trouvez l’élément.",
          "Sélectionnez Restaurer dans son menu.",
          "Avant de supprimer définitivement des éléments, exportez une sauvegarde si vous risquez d’en avoir de nouveau besoin.",
        ],
        links: [{ label: "Télécharger une sauvegarde", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Parcourir votre bibliothèque", href: "/" },
  },
  {
    slug: "images-and-videos", category: "Médias", title: "Garder des images et des vidéos",
    summary: "Collez des images, créez une galerie et gardez les fichiers vidéo de votre appareil.", minutes: "4 min de lecture",
    sections: [
      {
        id: "images",
        title: "Enregistrer des images",
        paragraphs: [
          "Les formats pris en charge sont PNG, JPEG, GIF, WebP et AVIF. Chaque image peut faire jusqu’à 20 MiB.",
          "Le titre, la note et l’adresse source sont facultatifs. Les formats non pris en charge ou les fichiers plus lourds doivent être convertis ou réduits.",
        ],
        steps: [
          "Ouvrez Enregistrer un élément.",
          "Sélectionnez Ajouter des fichiers, ou collez une image avec Ctrl + V ou Cmd + V.",
          "Choisissez les fichiers image si besoin.",
          "Ajoutez des détails si besoin.",
          "Sélectionnez Enregistrer.",
        ],
        visual: { kind: "video", src: "/marketing/capture-image-demo", poster: captureImagePoster.src, caption: "Avec l’extension, faites un clic droit sur une image et choisissez « Enregistrer dans Keepall »." },
        links: [{ label: "Enregistrer des images directement depuis les sites", href: "/help/chrome-capture#right-click" }],
      },
      {
        id: "gallery",
        title: "Parcourir une galerie d’images",
        paragraphs: [
          "Un élément image peut contenir plusieurs images. La première image sert de couverture. L’élément complet propose des commandes pour ajouter, remplacer ou retirer des images.",
          "Défilement affiche la galerie verticalement. Diaporama affiche une image à la fois. Changer de vue conserve votre position.",
          "La visionneuse plein écran propose le zoom et la navigation dans la galerie. La fermer vous ramène aux détails de l’élément.",
        ],
        steps: [
          "Ouvrez l’élément image.",
          "Sélectionnez Défilement ou Diaporama.",
          "Pour ouvrir la visionneuse plein écran, sélectionnez la grande image.",
        ],
      },
      {
        id: "palette",
        title: "Extraire et copier des couleurs",
        paragraphs: [
          "Extraire la palette relève jusqu’à six couleurs, sur votre appareil. La carte Palette apparaît sous son image, avant les notes personnelles.",
          "Sélectionner un échantillon copie son code hexadécimal. Une coche confirme la copie. Son menu permet de copier le code ou de rechercher des couleurs proches.",
          "La carte Palette peut être réduite ou développée. Actualiser la palette relance l’analyse. Annuler l’arrête. Réessayer d’extraire la palette relance une analyse qui a échoué.",
          "L’analyse accepte les images jusqu’à 32 mégapixels. La limite d’enregistrement, distincte, est de 20 MiB.",
          "La recherche par couleur accepte color:red ou color:#FF0000. Des mots peuvent affiner les résultats, comme color:red ticket. Seules les images dont la palette a été extraite correspondent.",
        ],
        steps: [
          "Ouvrez le menu de l’image enregistrée.",
          "Sélectionnez Extraire la palette.",
          "Pour copier un code hexadécimal, sélectionnez un échantillon.",
          "Pour ouvrir le menu d’un échantillon avec le pointeur, faites un clic droit dessus.",
          "Au clavier, placez le focus sur l’échantillon.",
          "Appuyez sur Maj + F10.",
          "Sélectionnez Rechercher des couleurs proches dans la bibliothèque.",
        ],
        visual: { kind: "image", src: imageToolsImage.src, width: imageToolsImage.width, height: imageToolsImage.height, alt: "Une image enregistrée, avec sa palette extraite et le texte reconnu de la capture d’écran", caption: "Les résultats Palette et Texte de la capture d’écran restent à côté de leur image d’origine." },
        links: [{ label: "Rechercher par couleur et par mots", href: "/help/search#colors" }],
      },
      {
        id: "image-text",
        title: "Lire et rechercher le texte des images",
        paragraphs: [
          "Extraire le texte reconnaît le texte en anglais dans les images enregistrées. La carte Texte de la capture d’écran apparaît sous son image, avant les notes personnelles.",
          "La progression s’affiche pendant la reconnaissance. Annuler l’arrête. Réessayer d’extraire le texte relance une tentative qui a échoué. Extraire à nouveau le texte remplace les résultats précédents.",
          "Le bouton de copie copie le résultat et affiche une coche. La carte Texte de la capture d’écran peut être réduite ou développée. La reconnaissance peut faire des erreurs.",
          "Chaque image d’une galerie a sa propre palette et son propre texte reconnu. Remplacer ou retirer une image supprime son analyse. Les sauvegardes incluent ces résultats.",
          "La reconnaissance s’exécute sur votre appareil, sans envoyer les images. La première utilisation télécharge le moteur et les données de langue anglaise depuis les fichiers de Keepall : elle nécessite donc une connexion.",
          "Ensuite, la reconnaissance hors ligne nécessite tous les fichiers du moteur et l’app en cache. Les fichiers manquants nécessitent une connexion Internet. Les résultats existants restent disponibles localement, pour la lecture comme pour la recherche.",
          "Extraire le texte ne reconnaît pas les pages de PDF numérisées et ne transcrit pas les vidéos. L’analyse accepte les images jusqu’à 32 mégapixels. La limite d’enregistrement est de 20 MiB.",
        ],
        steps: [
          "Ouvrez le menu de l’image enregistrée.",
          "Sélectionnez Extraire le texte.",
          "Attendez la fin de la reconnaissance.",
          "Comparez le résultat avec l’image.",
          "Pour retrouver l’image plus tard, recherchez des mots du résultat vérifié.",
        ],
      },
      {
        id: "videos",
        title: "Enregistrer un fichier vidéo",
        paragraphs: [
          "Les fichiers pris en charge sont MP4 et WebM, jusqu’à 100 MiB chacun. La lecture nécessite un navigateur compatible avec le codec du fichier.",
          "Un lien vers un site de vidéos enregistre seulement l’adresse. Il ne télécharge pas la vidéo et ne crée pas de transcription.",
        ],
        steps: [
          "Ouvrez Enregistrer un élément.",
          "Sélectionnez Ajouter des fichiers.",
          "Choisissez le fichier vidéo.",
          "Ajoutez un titre ou une note si besoin.",
          "Sélectionnez Enregistrer.",
          "Ouvrez l’élément enregistré pour lire la vidéo.",
        ],
        visual: { kind: "image", src: videoImage.src, width: videoImage.width, height: videoImage.height, alt: "Une vidéo enregistrée localement, avec les commandes de lecture du navigateur et une note personnelle", caption: "Les fichiers vidéo locaux se lisent dans Keepall quand le navigateur prend en charge leur codec." },
      },
      {
        id: "media-backup",
        title: "Sauvegarder les images et les vidéos",
        paragraphs: [
          "Les sauvegardes ZIP de Keepall incluent les fichiers image et vidéo enregistrés. Sans sauvegarde, la bibliothèque dépend du stockage du navigateur actuel.",
        ],
        steps: [
          "Exportez une sauvegarde avant d’effacer les données du site ou de changer d’appareil.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Les paramètres de sauvegarde, avec les boutons pour exporter et importer une sauvegarde", caption: "Exporter une sauvegarde inclut les fichiers image et vidéo stockés dans votre bibliothèque." },
        links: [{ label: "Importer des fichiers ou un dossier", href: "/help/import#images" }, { label: "Télécharger une sauvegarde de la bibliothèque", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "import", category: "Importer vos éléments", title: "Importer des fichiers et des favoris",
    summary: "Importez des documents, les favoris de votre navigateur, des images ou une sauvegarde Keepall.", minutes: "3 min de lecture",
    sections: [
      {
        id: "documents",
        title: "Importer des documents",
        paragraphs: [
          "Ajouter des fichiers, dans Enregistrer un élément, importe les fichiers PDF, texte UTF-8 et Markdown. Importation groupée accepte plusieurs fichiers ou un dossier.",
          "Le filtre Notes inclut le texte et le Markdown importés. Le filtre Documents inclut tous les types de documents importés.",
          "Les PDF sont limités à 50 MiB et 1 000 pages. Les fichiers TXT et Markdown sont limités à 10 MiB chacun. Les PDF numérisés s’affichent, mais leur texte n’est pas reconnu.",
        ],
        links: [{ label: "Lire des PDF, du Markdown et des fichiers texte", href: "/help/documents" }],
      },
      {
        id: "bookmarks",
        title: "Importer les favoris du navigateur",
        paragraphs: [
          "Les navigateurs exportent leurs favoris en HTML. Les sauvegardes Keepall utilisent un autre format.",
          "L’option Dossier du navigateur → « Non classés » uniquement ne change la collection que des liens existants qui n’en ont pas. Garder les collections Keepall conserve la collection de chaque lien existant.",
          "Les dossiers du navigateur l’emportent attribue les dossiers du navigateur même aux liens existants qui ont déjà une collection. Les nouveaux liens reçoivent leur dossier du navigateur. Les étiquettes du navigateur sont toujours ajoutées.",
        ],
        steps: [
          "Exportez vos favoris en HTML depuis le gestionnaire de favoris de votre navigateur.",
          "Ouvrez Enregistrer un élément.",
          "Sélectionnez Importation groupée.",
          "Sélectionnez Importer les favoris du navigateur.",
          "Choisissez le fichier HTML exporté.",
          "Choisissez la règle pour les collections.",
          "Sélectionnez Importer des favoris.",
          "Vérifiez le nombre de favoris ajoutés, fusionnés et ignorés.",
          "Sélectionnez Terminé.",
        ],
        visual: { kind: "image", src: bookmarkImportImage.src, width: 960, height: 1116, alt: "La fenêtre d’importation des favoris, avec ses trois choix pour mettre à jour les collections existantes", caption: "Choisissez quelle collection l’emporte quand le lien d’un favori est déjà dans Keepall." },
      },
      {
        id: "images",
        title: "Importer des fichiers ou un dossier",
        paragraphs: [
          "Importation groupée lit les dossiers imbriqués. Plusieurs images peuvent être enregistrées comme Un seul élément image ou comme Éléments image distincts.",
          "Un seul élément image crée une galerie et accepte une légende. Les documents, les vidéos et les fichiers de types différents sont toujours enregistrés séparément. Les documents HTML ne sont pas pris en charge.",
          "Les dossiers donnent leur nom à la collection, sauf si une collection est déjà choisie. Non classés retire cette attribution. Ajouter des fichiers peut compléter l’importation en cours.",
          "Annuler avant Enregistrer laisse la bibliothèque inchangée. Réessayer les fichiers en échec conserve les éléments déjà enregistrés.",
        ],
        steps: [
          "Ouvrez Enregistrer un élément.",
          "Sélectionnez Importation groupée.",
          "Sélectionnez Importer des fichiers ou Importer un dossier.",
          "Choisissez les fichiers ou le dossier.",
          "Pour plusieurs images, choisissez Un seul élément image ou Éléments image distincts.",
          "Choisissez des étiquettes et une collection si besoin.",
          "Sélectionnez Enregistrer.",
          "Si certains fichiers échouent, sélectionnez Réessayer les fichiers en échec.",
        ],
        visual: { kind: "image", src: bulkImportImage.src, width: 960, height: 792, alt: "La fenêtre d’importation groupée, avec les options pour importer des fichiers, un dossier ou les favoris du navigateur", caption: "Ouvrez Enregistrer un élément, puis Importation groupée. Les fichiers de sauvegarde s’importent dans Paramètres." },
      },
      {
        id: "backup",
        title: "Importer une sauvegarde Keepall",
        paragraphs: [
          "Les sauvegardes prises en charge sont les fichiers .keepall.zip et les anciens fichiers JSON de Keepall. Keepall vérifie le fichier entier avant de le comparer à la bibliothèque actuelle.",
          "La comparaison indique la date de la sauvegarde, les éléments, la corbeille, les étiquettes, les collections et les médias.",
          "Fusionner ajoute les éléments manquants. Les éléments correspondants peuvent recevoir des détails enregistrés plus récents. Les étiquettes sont combinées. Remplacer la bibliothèque efface les données actuelles, corbeille comprise, après une confirmation distincte.",
          "Lors d’une fusion, le texte modifié sur un seul appareil remplace le texte précédent, suppressions comprises. Si vous avez modifié la même note sur les deux appareils, elle garde les deux versions, l’une sous l’autre, et vous pouvez supprimer la partie inutile. Un document dont le fichier a changé sur les deux appareils devient deux éléments. Les images des deux côtés sont conservées.",
          "La première fusion après la mise à jour de Keepall peut garder les deux versions d’un texte modifié avant la mise à jour.",
          "Remplacer la bibliothèque rétablit les raccourcis clavier de l’app sauvegardés. Fusionner conserve les raccourcis actuels.",
        ],
        steps: [
          "Exportez une sauvegarde de la bibliothèque actuelle avant de la remplacer.",
          "Ouvrez Paramètres.",
          "Sélectionnez Stockage et sauvegardes.",
          "Sélectionnez Importer une sauvegarde.",
          "Choisissez le fichier de sauvegarde.",
          "Vérifiez la comparaison.",
          "Sélectionnez Fusionner ou Remplacer la bibliothèque.",
          "Si vous remplacez la bibliothèque, lisez la confirmation distincte avant de continuer.",
          "Vérifiez les notes et les médias importés avant de supprimer la copie d’origine.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Comprendre le stockage et les sauvegardes", href: "/help/storage-and-backups" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  {
    slug: "storage-and-backups", category: "Vos données", title: "Comprendre le stockage et les sauvegardes",
    summary: "Vérifiez le stockage local, exportez des sauvegardes et transférez votre bibliothèque.", minutes: "3 min de lecture",
    sections: [
      {
        id: "storage",
        title: "Où la bibliothèque est stockée",
        paragraphs: [
          "Keepall stocke la bibliothèque dans IndexedDB, une base de données du navigateur sur cet appareil. Elle contient les liens, les notes, les articles, les fichiers, les collections et les étiquettes.",
          "Aucun compte n’est nécessaire. Chaque navigateur, profil, appareil et adresse de site a sa propre bibliothèque. Il n’y a pas de synchronisation automatique dans le cloud.",
          "Effacer les données du site peut effacer la bibliothèque. Un nettoyage du navigateur ou de l’appareil peut aussi la supprimer. Une sauvegarde à part vous donne une copie de secours.",
        ],
      },
      {
        id: "download",
        title: "Exporter une sauvegarde",
        paragraphs: [
          "Une sauvegarde .keepall.zip inclut les données de la bibliothèque, les articles, les images, les vidéos et les documents, y compris les éléments de la corbeille.",
          "Keepall ne chiffre pas les sauvegardes et ne les protège pas par un mot de passe. Toute personne qui a le fichier peut lire son contenu.",
          "Une copie sur un autre appareil ou un service de stockage vous protège si vous perdez cet appareil.",
        ],
        steps: [
          "Après des ajouts importants, ouvrez Paramètres.",
          "Sélectionnez Stockage et sauvegardes.",
          "Trouvez Sauvegarde.",
          "Sélectionnez Exporter une sauvegarde.",
          "Gardez le fichier téléchargé dans un autre emplacement.",
          "Avant d’effacer les données du navigateur, de réinitialiser un appareil ou de changer de navigateur, exportez une nouvelle sauvegarde.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Les paramètres de sauvegarde de Keepall, avec les boutons pour exporter et importer une sauvegarde", caption: "Choisissez Exporter une sauvegarde pour télécharger votre bibliothèque." },
        links: [{ label: "Ouvrir les paramètres de sauvegarde", href: "/settings#backup-heading" }],
      },
      {
        id: "automatic",
        title: "Configurer les sauvegardes dans un dossier",
        paragraphs: [
          "Les sauvegardes dans un dossier nécessitent un navigateur compatible et une autorisation de lecture et d’écriture. Dans les autres navigateurs, utilisez Exporter une sauvegarde.",
          "Keepall enregistre la première sauvegarde immédiatement. Le navigateur peut mémoriser l’accès au dossier pour les prochaines visites et les mises à jour de l’app.",
          "Tant que Keepall est ouvert, les données modifiées sont sauvegardées environ toutes les 30 minutes. Un onglet inactif ou la mise en veille de l’appareil peut retarder une sauvegarde. Si rien n’a changé, aucun fichier n’est créé.",
          "Les vérifications en arrière-plan ne demandent pas d’autorisation. Reconnecter le dossier rétablit un accès perdu. En cas d’échec, les sauvegardes terminées sont conservées et Keepall réessaie au bout de 30 minutes.",
          "Sauvegarder maintenant lance une sauvegarde manuellement. Keepall conserve les trois dernières sauvegardes vérifiées de cette bibliothèque dans le dossier choisi.",
          "Si une bibliothèque sauvegardée devient vide, les sauvegardes et le nettoyage se mettent en pause pour préserver les copies de secours. Ajouter un élément ou importer une sauvegarde les relance.",
          "Désactiver les sauvegardes dans un dossier arrête les nouvelles sauvegardes et conserve les fichiers terminés. Importer une sauvegarde restaure un fichier enregistré. Effacer les données du site supprime aussi la connexion au dossier.",
          "Un dossier sur cet appareil ne vous protège pas si vous perdez l’appareil. Pour cela, gardez une autre copie ailleurs.",
        ],
        steps: [
          "Ouvrez Paramètres.",
          "Sélectionnez Stockage et sauvegardes.",
          "Sélectionnez Choisir le dossier de sauvegarde.",
          "Choisissez un dossier vide, réservé aux sauvegardes Keepall.",
          "Autorisez l’accès en lecture et en écriture.",
          "Vérifiez que la première sauvegarde se termine.",
        ],
        links: [{ label: "Ouvrir les paramètres de sauvegarde", href: "/settings#backup-heading" }],
      },
      {
        id: "restore",
        title: "Restaurer ou transférer la bibliothèque",
        paragraphs: [
          "Fusionner ajoute les éléments manquants et peut reprendre des détails plus récents pour les éléments correspondants. Les étiquettes sont combinées. Remplacer la bibliothèque efface les éléments actuels, corbeille comprise, après confirmation.",
          "L’importation d’une sauvegarde transfère une copie, une seule fois. Elle ne garde pas les bibliothèques synchronisées.",
        ],
        steps: [
          "Ouvrez Keepall dans le navigateur ou l’app de destination.",
          "Ouvrez Paramètres.",
          "Sélectionnez Stockage et sauvegardes.",
          "Sélectionnez Importer une sauvegarde.",
          "Choisissez le fichier de sauvegarde.",
          "Vérifiez les détails du fichier et les totaux de la bibliothèque actuelle.",
          "Sélectionnez Fusionner ou Remplacer la bibliothèque.",
          "Vérifiez les éléments restaurés avant de supprimer la copie d’origine.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Suivre le guide d’importation", href: "/help/import#backup" }],
      },
      {
        id: "mobile",
        title: "Protéger le stockage sur téléphone",
        paragraphs: [
          "Chrome sur Android et Safari sur les iPhone et iPad récents prennent en charge le stockage local de Keepall. La capacité dépend du navigateur et de l’espace libre sur l’appareil.",
          "L’installation ne donne pas un stockage illimité. Keepall demande à être protégé du nettoyage automatique du navigateur. C’est le navigateur qui décide d’accorder ou non cette protection.",
          "L’installation et une utilisation régulière peuvent aider le navigateur à l’accorder. Sans protection, le manque d’espace peut entraîner la suppression des données. Effacer les données du site peut effacer même une bibliothèque protégée.",
          "Sur iPhone et iPad, l’app de l’écran d’accueil a une bibliothèque distincte de celle de Safari. Exporter puis importer une sauvegarde transfère vos éléments existants.",
        ],
        steps: [
          "Vérifiez l’état du stockage persistant dans Paramètres.",
          "Sur iPhone ou iPad, installez Keepall avant de constituer votre bibliothèque.",
          "Exportez une sauvegarde après des ajouts importants.",
          "Gardez une copie en dehors de l’app.",
          "Utilisez une fenêtre de navigation normale pour une bibliothèque que vous voulez garder.",
        ],
        links: [{ label: "La politique de stockage web d’Apple", href: "https://webkit.org/blog/14403/updates-to-storage-policy/" }, { label: "Comment Chrome protège le stockage local", href: "https://web.dev/articles/persistent-storage" }, { label: "La séparation du stockage de l’écran d’accueil chez Apple", href: "https://webkit.org/blog/14787/webkit-features-in-safari-17-2/#web-apps" }],
      },
      {
        id: "space",
        title: "Vérifier l’espace de stockage",
        paragraphs: [
          "Stockage et sauvegardes indique une estimation de l’espace utilisé par le navigateur et de l’espace alloué, ainsi que l’état de la protection du stockage. Ces valeurs peuvent changer. La protection du stockage ne remplace pas une sauvegarde.",
          "Les grandes images et les vidéos prennent plus de place.",
        ],
        steps: [
          "Ouvrez Paramètres.",
          "Sélectionnez Stockage et sauvegardes.",
          "Si le stockage est plein, exportez une sauvegarde avant de retirer des éléments.",
        ],
        visual: { kind: "image", src: storageSettingsImage.src, width: 1552, height: 1066, alt: "Les paramètres de stockage de Keepall, avec l’espace utilisé dans le navigateur et l’état de la protection", caption: "Vérifiez l’état de votre propre stockage dans Paramètres. Les valeurs de cet exemple seront différentes des vôtres." },
      },
      {
        id: "previews",
        title: "Requêtes Internet pour les aperçus",
        paragraphs: [
          "Pour l’aperçu d’un lien, Keepall peut envoyer l’URL enregistrée à son service d’aperçu. Ce service contacte le site et l’hébergeur des images.",
          "Ces requêtes n’incluent ni vos notes personnelles, ni vos collections, ni vos étiquettes.",
          "Sans image d’aperçu locale, l’icône d’un lien peut se charger depuis le service de favicons de Google. Ce service reçoit le nom d’hôte du lien.",
          "L’icône peut aussi se charger depuis l’adresse du favicon du site. La capture d’un article envoie son URL au serveur de Keepall pour demander la page publique et les images prises en charge.",
        ],
        links: [{ label: "Lire les détails de confidentialité de Keepall", href: "/privacy" }, { label: "Lire les détails de confidentialité de l’extension", href: "/extension-privacy" }],
      },
    ],
    action: { label: "Ouvrir les Paramètres", href: "/settings#storage" },
  },
  {
    slug: "offline", category: "Usage quotidien", title: "Utiliser Keepall hors ligne",
    summary: "Préparez la lecture hors ligne et voyez quelles actions nécessitent Internet.", minutes: "2 min de lecture",
    sections: [
      {
        id: "prepare",
        title: "Préparer l’utilisation hors ligne",
        paragraphs: [
          "L’accès hors ligne nécessite une copie de l’app en cache. Une première visite ou une page qui n’est pas en cache nécessite une connexion Internet.",
          "L’app en cache doit rester dans le même navigateur ou la même app installée.",
        ],
        steps: [
          "Quand vous êtes en ligne, ouvrez la bibliothèque.",
          "Si la bibliothèque ne s’ouvre pas hors ligne, reconnectez-vous à Internet.",
          "Ouvrez de nouveau Keepall.",
        ],
      },
      {
        id: "available",
        title: "Ce qui fonctionne hors ligne",
        paragraphs: [
          "Avec l’app en cache et les données locales, vous pouvez parcourir et rechercher vos éléments enregistrés. Les notes, les articles enregistrés, les documents, les images et les vidéos locales restent disponibles.",
          "Vous pouvez aussi modifier la bibliothèque localement. Cette disponibilité dépend du navigateur, qui doit conserver l’app et les données.",
        ],
        steps: [
          "Exportez régulièrement des sauvegardes.",
        ],
        visual: { kind: "offline" },
      },
      {
        id: "internet",
        title: "Ce qui nécessite Internet",
        paragraphs: [
          "Les sites d’origine nécessitent en général une connexion Internet. Enregistrer une URL seule n’enregistre pas le texte de son article.",
          "La capture d’articles, leur mise à jour, les nouveaux aperçus de liens et le téléchargement d’images depuis les sites nécessitent une connexion Internet.",
          "Les enregistrements depuis l’extension nécessitent l’accès aux fichiers de l’app Keepall en cache. Une confirmation d’enregistrement indique que la capture a réussi.",
        ],
        steps: [
          "Quand vous êtes en ligne, sélectionnez Enregistrer pour lire hors ligne sur la page complète du lien pour enregistrer le texte de l’article.",
          "Si un enregistrement depuis l’extension échoue hors ligne, reconnectez-vous à Internet.",
          "Relancez l’enregistrement.",
          "Attendez la confirmation d’enregistrement.",
        ],
      },
      {
        id: "updates",
        title: "Installer une mise à jour de l’app",
        paragraphs: [
          "Keepall affiche un avis quand une nouvelle version de l’app est prête. Recharger met l’app à jour. Cela ne sauvegarde pas la bibliothèque.",
        ],
        steps: [
          "Terminez vos modifications.",
          "Enregistrez vos modifications.",
          "Sélectionnez Recharger dans l’avis de mise à jour.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Les paramètres de sauvegarde de Keepall, avec le bouton pour exporter une sauvegarde", caption: "Exportez une sauvegarde tant que votre bibliothèque est disponible. Gardez-la en dehors de l’app." },
        links: [{ label: "Garder une sauvegarde de votre bibliothèque", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Ouvrir votre bibliothèque", href: "/" },
  },
  ...focusedGuides,
  agentsGuide,
];
