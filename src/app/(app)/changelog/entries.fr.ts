import type { ChangelogEntry } from "./entries";

/**
 * The changelog in French, entry for entry with ./entries.ts. Ids, dates, section labels, and guide
 * paths stay as in English; the page translates the labels and localises the paths.
 */
export const changelogEntries: ChangelogEntry[] = [
  {
    id: "2026-12-24-safer-edits-and-faster-items",
    date: "2026-12-24",
    title: "Des modifications mieux protégées, et des éléments qui s’ouvrent aussitôt",
    summary: "Keepall protège vos modifications quand vous utilisez deux onglets ou fusionnez deux appareils, demande confirmation avant de perdre des modifications non enregistrées et ouvre les éléments plus vite.",
    sections: [
      { label: "Improved", notes: [
        "Lors de la fusion d’une sauvegarde, une modification de texte faite sur un seul appareil est conservée. Si vous avez modifié la même note sur les deux, elle garde les deux versions, l’une sous l’autre. Mettez Keepall à jour sur chaque appareil avant de fusionner. La première fusion qui suit peut garder les deux versions d’un texte modifié auparavant.",
        "Les éléments s’ouvrent aussitôt depuis la bibliothèque, sans attendre le réseau. Les grandes bibliothèques répondent plus vite quand vous faites une recherche ou revenez sur l’onglet.",
        "Keepall vérifie chaque sauvegarde avant son téléchargement. Si un fichier manquant bloque une sauvegarde, il nomme les éléments à corriger.",
      ] },
      { label: "Fixed", notes: [
        "Quand vous modifiez le même élément dans deux onglets, le second enregistrement ne remplace plus le premier. Si le même texte a changé des deux côtés, Keepall suspend l’enregistrement et vous montre d’abord la version la plus récente.",
        "Revenir en arrière, recharger la page ou fermer un onglet demande confirmation si un éditeur contient des modifications non enregistrées. Le texte saisi dans « Enregistrer un élément » reste en place quand vous joignez des images ou une vidéo.",
        "Après une recherche ou un filtre, les liens d’étiquette, de collection et « Non classés » d’un élément ouvert mènent de nouveau au bon endroit.",
        "Les favoris importés gardent intactes les adresses et les étiquettes qui contiennent un &. Les liens qui ne diffèrent que par leur port sont enregistrés séparément.",
      ] },
    ],
    guides: [{ label: "Importer une sauvegarde Keepall", href: "/help/import#backup" }],
  },
  {
    id: "2026-12-20-phone-library",
    date: "2026-12-20",
    title: "Plus de place pour votre bibliothèque sur téléphone",
    summary: "Sur un téléphone, la bibliothèque occupe toute la largeur de l’écran, sous une barre supérieure plus courte.",
    sections: [
      { label: "Improved", notes: [
        "La barre latérale n’occupe plus une bande de l’écran. Ouvrez-la avec le bouton à côté de la recherche. Elle est fermée au départ.",
        "La barre supérieure tient sur deux lignes au lieu de trois : d’abord la recherche et l’enregistrement d’un élément, puis les options d’affichage.",
      ] },
    ],
  },
  {
    id: "2026-12-19-start-cards-and-capture",
    date: "2026-12-19",
    title: "Des débuts plus simples, et Keepall Capture 0.7.1",
    summary: "Une bibliothèque vide propose désormais quatre façons de commencer, et la dernière version de Keepall Capture est sur le Chrome Web Store.",
    sections: [
      { label: "New", notes: [
        "Une bibliothèque vide propose quatre cartes : enregistrer votre premier élément, essayer avec des exemples, importer vos favoris ou installer l’extension Chrome.",
        "Les exemples montrent chaque type d’élément : notes, liens, images, une vidéo et un PDF. « Retirer les exemples », en haut de la bibliothèque, les déplace tous dans la corbeille.",
        "Depuis une bibliothèque vide, choisissez le fichier de favoris de votre navigateur : l’import démarre aussitôt. Vous pouvez l’annuler.",
        "Keepall Capture 0.7.1 est sur le Chrome Web Store, en français, en arabe et en espagnol. L’extension suit la langue de Chrome.",
      ] },
      { label: "Fixed", notes: [
        "Avec Keepall Capture 0.7.1, les agents connectés accèdent toujours à votre bibliothèque après une mise à jour ou un rechargement de l’extension.",
        "La notification d’enregistrement de Keepall Capture se ferme de nouveau d’elle-même quand le pointeur la quitte.",
      ] },
    ],
    guides: [{ label: "Importer les favoris du navigateur", href: "/help/import#bookmarks" }],
  },
  {
    id: "2026-12-18-usage-stats-switch",
    date: "2026-12-18",
    title: "Choisissez de partager ou non des statistiques d’usage",
    summary: "Keepall compte les fonctions utilisées, jamais ce que vous enregistrez. Vous pouvez maintenant désactiver ce comptage.",
    sections: [
      { label: "New", notes: [
        "Dans Paramètres, Général, réglez « Partager des statistiques d’usage anonymes » sur « Désactivé ». Ce choix s’applique à ce navigateur. Si votre navigateur envoie Do Not Track, l’option est déjà désactivée.",
        "Keepall compte l’usage des fonctions depuis le 12 décembre. Il n’envoie jamais de titres, de liens, de notes, de fichiers ni de termes de recherche.",
      ] },
    ],
    guides: [{ label: "Ce qui est partagé", href: "/privacy#hosting" }],
  },
  {
    id: "2026-12-02-tab-stays-in-dialogs",
    date: "2026-12-02",
    title: "Le clavier reste là où vous travaillez",
    summary: "Parcourir une boîte de dialogue ou un panneau avec Tab ne vous renvoie plus sur la page derrière, et les onglets du navigateur gardent le nom de leur page.",
    sections: [
      { label: "Fixed", notes: [
        "Appuyer rapidement sur Tab ou Maj+Tab dans une boîte de dialogue ou un panneau, comme « Enregistrer un élément », « Vider la corbeille » ou l’organisation d’un élément, garde le focus clavier à l’intérieur au lieu de le déplacer sur la page derrière.",
        "Les onglets du navigateur n’affichent plus, par moments, Keepall ou un titre en anglais à la place du nom de la page.",
      ] },
    ],
  },
  {
    id: "2026-12-01-open-source-licenses",
    date: "2026-12-01",
    title: "Les logiciels open source qui composent Keepall",
    summary: "Une page « Licences » liste les logiciels open source avec lesquels Keepall est conçu.",
    sections: [
      { label: "New", notes: [
        "« Licences », accessible depuis le pied de page du site et depuis les Paramètres, liste chaque paquet et chaque police open source fournis avec Keepall, avec le texte complet de leur licence.",
      ] },
    ],
    guides: [{ label: "Licences open source", href: "/licenses" }],
  },
  {
    id: "2026-11-30-tab-names-and-note-compare",
    date: "2026-11-30",
    title: "Des onglets nommés, et les modifications de notes côte à côte",
    summary: "Distinguez vos onglets Keepall d’un coup d’œil, et voyez exactement comment un agent veut modifier une note.",
    sections: [
      { label: "New", notes: [
        "Les onglets du navigateur affichent la page ouverte, par exemple une collection, une étiquette, un élément, la corbeille ou une section des Paramètres, suivie de Keepall : plusieurs onglets ouverts se distinguent facilement.",
        "Dans « Suggestions des agents », « Comparer » ouvre une modification de note proposée à côté de la note telle qu’elle est maintenant, ligne par ligne ou telle qu’elle s’affichera. Sur un téléphone, basculez entre « Maintenant » et « Après cette modification ».",
      ] },
      { label: "Improved", notes: [
        "Après l’application de suggestions, le résultat liste chaque élément modifié ou enregistré, avec un lien vers chacun.",
      ] },
    ],
    guides: [{ label: "Utiliser Keepall avec des agents IA", href: "/help/ai-agents" }],
  },
  {
    id: "2026-11-29-french-arabic-spanish",
    date: "2026-11-29",
    title: "Keepall en français, en arabe et en espagnol",
    summary: "Utilisez Keepall, et lisez son site et l’aide, en français, en arabe ou en espagnol. En arabe, tout se lit de droite à gauche.",
    sections: [
      { label: "New", notes: [
        "Choisissez votre langue dans Paramètres, Général, Apparence, Langue. Ce choix est enregistré sur cet appareil. Si votre navigateur préfère le français, Keepall s’ouvre en français.",
        "L’arabe et l’espagnol sont encore en cours de relecture par des personnes qui les parlent couramment : Keepall ne les choisit donc pas d’après la langue de votre navigateur. Choisissez-les dans les Paramètres.",
        "Le site et l’aide ont des pages en français, en arabe et en espagnol. Changez de langue avec les liens en bas de chaque page. Quand une langue est choisie dans l’application, l’aide s’ouvre dans cette langue.",
        "En arabe, l’application et le site s’affichent de droite à gauche. Keepall Capture suit la langue de Chrome, sens de droite à gauche compris, à partir de la version 0.7.0.",
      ] },
    ],
  },
  {
    id: "2026-11-27-jump-palette-and-checklists",
    date: "2026-11-27",
    title: "Accédez à n’importe quelle collection ou étiquette, et cochez vos listes de tâches",
    summary: "Trouvez une collection ou une étiquette depuis un seul champ de recherche, et cochez les tâches d’une note Markdown là où vous la lisez.",
    sections: [
      { label: "New", notes: [
        "Appuyez sur Ctrl+K (Cmd+K sur Mac) ou choisissez « Aller à… » dans la barre latérale pour rechercher vos collections et vos étiquettes. Utilisez les flèches et Entrée pour en ouvrir une. Un aperçu indique son nombre d’éléments et ses ajouts les plus récents, avec Ouvrir et Supprimer, ainsi qu’Épingler et Renommer pour les collections.",
        "Cochez les cases d’une liste de tâches Markdown sur la page de la note. La note est enregistrée aussitôt.",
      ] },
      { label: "Improved", notes: [
        "La barre latérale garde vos collections épinglées en vue. « Collections » et « Étiquettes » ouvrent la même recherche, limitée à ce type.",
      ] },
    ],
    guides: [{ label: "Mettre en forme une note avec Markdown", href: "/help/notes#format" }],
  },
  {
    id: "2026-11-23-agents-save-files-and-markdown",
    date: "2026-11-23",
    title: "Les agents enregistrent des fichiers, et vous voyez tout avant",
    summary: "Un agent connecté peut enregistrer des images, des vidéos, des PDF et des fichiers Markdown ou texte, et vous examinez chaque nouvel élément avant qu’il soit enregistré. Les notes Markdown peuvent surligner du texte dans la couleur d’accent de Keepall.",
    sections: [
      { label: "New", notes: [
        "Les agents peuvent enregistrer ce que vous pouvez enregistrer vous-même : des images, seules ou en galerie, des vidéos MP4 et WebM, des PDF et des fichiers Markdown ou texte, depuis leur ordinateur ou une adresse web. Les fichiers sont enregistrés comme avec « Ajouter des fichiers », avec les mêmes limites de taille.",
        "Dans une note Markdown, ==texte== surligne les mots dans la couleur d’accent rose de Keepall, dans la bibliothèque, les aperçus et Keepall Capture.",
      ] },
      { label: "Improved", notes: [
        "Les nouvelles notes, les nouveaux liens et les nouveaux fichiers d’un agent s’ouvrent dans « Suggestions des agents » avec tout leur contenu avant d’être enregistrés. Enregistrez chacun dans votre bibliothèque, changez d’abord sa collection ou ses étiquettes, ou choisissez « Ne pas enregistrer ».",
        "Les notes qu’un agent rédige en Markdown sont enregistrées en Markdown : les titres, les listes de tâches et les tableaux s’affichent correctement.",
      ] },
      { label: "Fixed", notes: [
        "Terminer le dernier élément dans « Examiner un par un » affiche « Examen terminé » au lieu de fermer l’examen.",
        "Dans « Suggestions des agents », la carte d’une nouvelle note affiche son texte, et plus seulement son titre, sous la case de sélection.",
      ] },
    ],
    guides: [
      { label: "Utiliser Keepall avec des agents IA", href: "/help/ai-agents" },
      { label: "Mettre en forme une note avec Markdown", href: "/help/notes#format" },
    ],
  },
  {
    id: "2026-11-22-connect-ai-agents",
    date: "2026-11-22",
    title: "Connectez un agent IA à votre bibliothèque",
    summary: "Laissez Claude Code, Codex, OpenCode ou un autre agent effectuer des recherches dans votre bibliothèque, regarder vos images enregistrées et vous aider à l’organiser, avec un chiffrement de bout en bout et sous votre contrôle.",
    sections: [
      { label: "New", notes: [
        "Dans Paramètres, Agents, choisissez votre agent et ce qu’il peut faire : « Lecture seule », « Suggérer des modifications » ou « Apporter des modifications ». Keepall vous donne une seule étape de configuration à coller dans l’agent. Vous n’avez rien d’autre à installer.",
        "Un agent connecté peut effectuer des recherches dans votre bibliothèque, lire les éléments en entier, regarder les images enregistrées, ajouter des étiquettes et des notes, déplacer des éléments d’une collection à l’autre, renommer des collections, placer des éléments dans la corbeille, et enregistrer de nouveaux liens et de nouvelles notes.",
        "Avec « Suggérer des modifications », rien ne change tant que vous n’avez pas examiné les suggestions. « Suggestions des agents », dans la barre latérale, affiche les suggestions en attente sous forme de cartes de bibliothèque. Ouvrez-en une pour voir l’élément, puis acceptez, modifiez ou ignorez chaque suggestion, ou appliquez ou refusez le reste en une fois.",
        "Chaque modification d’un agent garde une copie de ce qu’elle remplace. « Modifications récentes », dans Paramètres, montre ce que chaque agent a fait, et Annuler rétablit l’état précédent sans toucher à ce que vous avez modifié depuis. Si un dossier de sauvegarde est défini, approuver des suggestions enregistre d’abord une sauvegarde.",
      ] },
      { label: "Improved", notes: [
        "Les requêtes et les réponses sont chiffrées entre votre navigateur et l’ordinateur de l’agent. Le relais de Keepall les transmet sans pouvoir les lire. Ce qu’un agent lit est envoyé à son fournisseur d’IA, comme tout ce que vous partagez avec cet agent.",
        "L’agent peut accéder à votre bibliothèque tant qu’un onglet Keepall est ouvert. À partir de la version 0.6.0, Keepall Capture la garde accessible tant que Chrome est ouvert et affiche les suggestions en attente sur son icône dans la barre d’outils.",
      ] },
    ],
    guides: [
      { label: "Connecter un agent", href: "/settings#agents-connect-heading" },
      { label: "Ce que reçoivent les agents et le relais", href: "/privacy#agents" },
    ],
  },
  {
    id: "2026-11-12-capture-screenshots-and-notices",
    date: "2026-11-12",
    title: "Captures d’écran de pages, packs de contexte et notifications d’enregistrement plus fiables",
    summary: "Ajoutez des captures d’écran aux liens enregistrés, exportez votre bibliothèque pour un agent IA et comptez sur des notifications de Capture qui restent affichées en cas de problème.",
    sections: [
      { label: "New", notes: [
        "Une fois une page enregistrée par Keepall Capture, choisissez le bouton appareil photo dans la notification pour ajouter au lien une capture d’écran de ce qui est affiché. Faites défiler la page et ajoutez-en d’autres, jusqu’à huit. Vous pouvez aussi faire un clic droit sur une zone vide d’une page et choisir « Enregistrer la page avec une capture d’écran ». Chaque lien affiche ses captures d’écran dans une section que vous pouvez ouvrir en plein écran, et vous pouvez en choisir une comme couverture de la carte ou la supprimer.",
        "« Exporter pour un agent IA » transforme les résultats actuels ou les éléments sélectionnés en pack de contexte : un fichier ZIP avec une fiche Markdown pour chaque élément, un manifeste et, si vous le souhaitez, les fichiers d’origine. Avant le téléchargement, vous voyez le nombre d’éléments et une estimation de la taille du texte, et vous pouvez copier une ligne pour le fichier AGENTS.md de votre projet.",
      ] },
      { label: "Improved", notes: [
        "Les notifications d’enregistrement restent affichées après une erreur et indiquent ce qui s’est mal passé, avec un bouton qui ouvre les paramètres quand la cause est la connexion ou une autorisation. Un badge sur l’icône de la barre d’outils signale chaque enregistrement en cours.",
        "Appuyez sur Alt+Maj+K pour placer le focus clavier sur la notification d’enregistrement. Les lecteurs d’écran annoncent les notifications, et le focus revient sur la page quand vous en fermez une ou choisissez « Annuler ». Les notifications apparaissent aussi au-dessus des fenêtres pop-up des sites web.",
        "Le panneau de capture n’enregistre plus quand vous appuyez sur Entrée, peut enregistrer pendant le chargement des collections et reprend après un enregistrement interrompu. Si un lien a changé dans Keepall pendant que le panneau était ouvert, il charge la dernière version et conserve ce que vous avez saisi.",
        "La page Options vérifie la connexion à votre bibliothèque à son ouverture. Le champ d’adresse reste disponible pour exécuter Keepall en local pendant le développement.",
      ] },
      { label: "Fixed", notes: [
        "Saisir du texte dans la recherche de l’organiseur de la notification ne déclenche plus les raccourcis clavier propres au site web.",
      ] },
    ],
    guides: [{ label: "Enregistrer des fichiers depuis Chrome", href: "/help/chrome-capture#local-files" }],
  },
  {
    id: "2026-10-19-trash-undo-and-untitled-notes",
    date: "2026-10-19",
    title: "Annuler reste dans la barre de la bibliothèque",
    summary: "Un élément supprimé peut revenir depuis l’endroit où vous travailliez, et les notes sans titre restent lisibles.",
    sections: [
      { label: "Improved", notes: [
        "Quand vous placez un élément dans la corbeille, le bouton Annuler apparaît quelques secondes dans la barre supérieure de la bibliothèque. Il ne décale pas les cartes vers le bas. Le survol, le focus, une bibliothèque occupée ou un onglet masqué le gardent disponible. Si l’annulation échoue, la notification reste affichée jusqu’à ce que vous la fermiez.",
      ] },
      { label: "Fixed", notes: [
        "Une note sans titre ne répète plus sa première ligne à la fois comme titre et dans le corps du texte.",
      ] },
    ],
    guides: [{ label: "Restaurer des éléments depuis la corbeille", href: "/help/collections-and-tags#trash" }],
  },
  {
    id: "2026-10-08-capture-files-and-contact",
    date: "2026-10-08",
    title: "Enregistrez des fichiers depuis Chrome, et demandez de l’aide",
    summary: "Keepall Capture peut enregistrer des fichiers locaux depuis la page où vous êtes. La page Contact accueille vos questions, vos signalements de bugs et vos idées.",
    sections: [
      { label: "New", notes: [
        "Dans le panneau de Capture, choisissez « Ajouter des fichiers » pour les images, les vidéos MP4 ou WebM, les PDF, le texte et le Markdown, ou collez une image. Ces fichiers deviennent des éléments à part entière de la bibliothèque. Des fichiers de types différents sont enregistrés séparément, avec le suivi de la progression et la possibilité de réessayer ou d’annuler. « Importation groupée » ouvre la boîte de dialogue d’importation de Keepall et conserve le brouillon du panneau.",
        "Faites un clic droit sur l’icône de l’extension et choisissez « Ouvrir la bibliothèque Keepall » pour afficher un onglet de bibliothèque déjà ouvert ou en ouvrir un nouveau.",
        "La page Contact accepte les demandes d’aide, les signalements de bugs et les idées. Un signalement de bug demande votre navigateur, les étapes suivies et ce qui s’est mal passé. Les tickets GitHub restent disponibles si vous préférez un signalement public.",
      ] },
    ],
    guides: [
      { label: "Enregistrer des fichiers depuis Chrome", href: "/help/chrome-capture#local-files" },
      { label: "Ouvrir votre bibliothèque depuis Capture", href: "/help/chrome-capture#find-saves" },
      { label: "Contacter Keepall", href: "/contact" },
    ],
  },
  {
    id: "2026-10-07-read-find-and-review",
    date: "2026-10-07",
    title: "Lisez plus. Trouvez plus. Videz « Non classés ».",
    summary: "Articles enregistrés, couleurs des images, texte des captures d’écran et une façon ciblée d’organiser ce que vous avez gardé pour plus tard.",
    sections: [
      { label: "New", notes: [
        "Enregistrez un article lisible depuis les détails d’un lien pour le lire hors ligne. Les titres, les listes, les liens et les images d’article prises en charge restent dans la copie enregistrée. Recherchez dans son texte et incluez-le dans la sauvegarde de votre bibliothèque.",
        "Extrayez une palette de chaque image enregistrée. Copiez le code hexadécimal d’une couleur ou recherchez des teintes proches avec color:red ou color:#FF0000. Combinez les filtres de couleur avec des mots pour affiner vos résultats.",
        "Extrayez sur votre appareil le texte anglais des captures d’écran. Copiez le résultat ou retrouvez l’image par ses mots dans la recherche de la bibliothèque. La reconnaissance affiche sa progression et peut être annulée ou relancée ; les résultats et les palettes enregistrés sont inclus dans vos sauvegardes.",
        "Examinez « Non classés » un élément à la fois. Choisissez une collection, ajoutez des étiquettes, classez l’élément et passez au suivant, ignorez-le ou placez-le dans la corbeille. Annuler revient à l’action précédente, y compris après le dernier élément.",
        "Choisissez vos propres raccourcis clavier pour enregistrer, rechercher, passer de la grille à la liste et ouvrir l’aperçu, dans Paramètres. Enregistrez une seule touche ou une combinaison, vérifiez-la, puis confirmez. Rétablissez les valeurs par défaut quand vous le souhaitez.",
        "Survolez la carte d’une vidéo pour en voir un court aperçu sans le son avant de l’ouvrir. Les aperçus s’arrêtent quand vous quittez la carte ou faites défiler la page, et respectent le réglage de réduction des animations.",
      ] },
      { label: "Improved", notes: [
        "Une bibliothèque vide propose un premier enregistrement, l’importation de favoris et la restauration d’une sauvegarde. Quand une recherche ne donne rien, il est plus facile d’effacer les filtres et de chercher dans toute la bibliothèque.",
        "Les importations de favoris, de fichiers et de sauvegardes affichent leur progression. Annulez sans risque une importation en cours : les importations de fichiers terminées restent enregistrées, et la restauration d’une sauvegarde protège la bibliothèque d’une restauration partielle.",
        "Le lecteur vidéo dispose de commandes de lecture communes, de la recherche dans la vidéo, du réglage du volume, de la vitesse de lecture et du plein écran. Les palettes d’images et le texte des captures d’écran s’affichent sous leur image et peuvent être réduits séparément.",
        "En vue en liste, choisissez Auto ou une, deux ou trois colonnes. Les lignes compactes gardent les notes, les étiquettes et la collection près de chaque élément, avec un défilement et un redimensionnement de la barre latérale plus stables.",
      ] },
      { label: "Fixed", notes: [
        "Ouvrez la vue complète d’un lien enregistré depuis le menu de l’élément, en gardant le même élément que dans l’aperçu.",
        "Les sections de Paramètres changent sans clignoter. Basculer un PDF entre Pages et Continu ne fait plus bouger la mise en page de la visionneuse.",
        "L’enregistrement d’articles fonctionne via l’app publique, y compris pour les images intégrées prises en charge. Les modifications et les mises à jour de l’aperçu n’écrasent plus les changements les unes des autres.",
      ] },
    ],
    guides: [
      { label: "Couleurs des images et texte des captures d’écran", href: "/help/images-and-videos#palette" },
      { label: "Examiner « Non classés »", href: "/help/collections-and-tags#unsorted-review" },
      { label: "Choisir les raccourcis clavier de l’app", href: "/help/collections-and-tags#app-shortcuts" },
      { label: "Enregistrer des articles pour les lire hors ligne", href: "/help/saved-articles" },
    ],
  },
  {
    id: "2026-10-06-pdf-documents",
    date: "2026-10-06",
    title: "Les PDF ont aussi leur place dans votre bibliothèque",
    summary: "Gardez vos documents à côté de vos autres éléments et retrouvez-les grâce au texte qu’ils contiennent.",
    sections: [
      { label: "New", notes: [
        "Importez des PDF locaux, lisez-les en affichage Pages ou Continu, zoomez, sélectionnez du texte et téléchargez l’original. Ajoutez un titre, une note personnelle, des étiquettes et une collection sans modifier le PDF lui-même.",
        "Recherchez dans le texte sélectionnable des PDF, avec des extraits surlignés. Les PDF numérisés peuvent être consultés, mais les images de leurs pages ne sont pas prises en compte par la recherche. L’affichage et l’extraction du texte se font sur votre appareil.",
      ] },
    ],
    guides: [{ label: "Importer et lire des documents", href: "/help/import#documents" }],
  },
  {
    id: "2026-10-05-folder-backups-and-text-files",
    date: "2026-10-05",
    title: "Sauvegardes automatiques dans un dossier et fichiers modifiables",
    summary: "Une copie de récupération qui suit votre bibliothèque, et une place pour vos fichiers texte et Markdown.",
    sections: [
      { label: "New", notes: [
        "Choisissez un dossier de sauvegarde dans un navigateur compatible. Keepall y écrit une première sauvegarde, puis sauvegarde les données modifiées de la bibliothèque toutes les 30 minutes tant que l’app est ouverte. Il garde les trois dernières sauvegardes vérifiées.",
        "Importez des fichiers .txt et .md, modifiez la copie de Keepall, ajoutez une note personnelle et téléchargez le fichier enregistré. Recherchez dans tout le texte, y compris au-delà de l’aperçu raccourci.",
      ] },
      { label: "Improved", notes: [
        "Importez plusieurs fichiers à la fois et relancez ceux qui ont échoué sans dupliquer ceux qui ont réussi. Les documents enregistrés et leurs modifications sont inclus dans les sauvegardes.",
      ] },
      { label: "Fixed", notes: [
        "Une fusion de sauvegarde qui échoue annule ses modifications : une restauration interrompue ne laisse donc pas une bibliothèque modifiée à moitié. Les résultats de recherche restent stables pendant la saisie.",
      ] },
    ],
    guides: [
      { label: "Configurer les sauvegardes dans un dossier", href: "/help/storage-and-backups#automatic" },
      { label: "Importer du texte et du Markdown", href: "/help/import#documents" },
    ],
  },
  {
    id: "2026-10-02-import-and-folder-previews",
    date: "2026-10-02",
    title: "Importez un dossier en gardant la main",
    summary: "Une importation groupée plus claire et des aperçus de collections qui montrent ce que vous avez enregistré.",
    sections: [
      { label: "Improved", notes: [
        "Ouvrez l’importation de favoris ou d’un dossier d’images depuis l’action « Importation groupée » du panneau « Enregistrer un élément ». La préparation du dossier affiche sa progression avant que vous ne confirmiez l’enregistrement.",
        "Retirez des images une à une d’un enregistrement en attente, ou retirez-les toutes. Revenir au panneau conserve le reste de votre brouillon.",
        "Les dossiers de collections affichent des aperçus actualisés, et les icônes des liens sont placées de façon plus cohérente.",
      ] },
    ],
    guides: [{ label: "Importer vos éléments", href: "/help/import" }],
  },
  {
    id: "2026-10-01-browse-with-the-keyboard",
    date: "2026-10-01",
    title: "Parcourez sans ouvrir chaque élément",
    summary: "Continuez à parcourir votre bibliothèque avec des aperçus rapides et la navigation au clavier.",
    sections: [
      { label: "New", notes: [
        "Placez le focus sur un élément de la bibliothèque et utilisez les touches fléchées pour parcourir. Espace ouvre l’aperçu, les flèches continuent de parcourir les résultats et Entrée ouvre l’élément complet. Échap remet le focus sur l’élément que vous consultiez.",
        "Actualisez manuellement l’aperçu d’un lien quand il faut réessayer de récupérer son titre ou son image.",
      ] },
      { label: "Improved", notes: [
        "La recherche prend en charge les expressions entre guillemets et le tri « Pertinence ». L’affichage des images propose Ajuster et Défilement, avec un arrière-plan au choix selon l’image.",
      ] },
      { label: "Fixed", notes: [
        "Les aperçus automatiques des liens reprennent après la navigation entre les collections, et les menus des éléments restent stables pendant que vous parcourez la bibliothèque.",
      ] },
    ],
    guides: [{ label: "Parcourir et prévisualiser votre bibliothèque", href: "/help/getting-started#find-it" }],
  },
  {
    id: "2026-09-30-organize-and-restore",
    date: "2026-09-30",
    title: "Plus de place pour organiser, plus de clarté avant de restaurer",
    summary: "Des vues dédiées aux collections et aux étiquettes, et la possibilité d’inspecter une sauvegarde avant de l’importer.",
    sections: [
      { label: "New", notes: [
        "Parcourez les collections et les étiquettes dans leurs propres vues de la bibliothèque. Choisissez « Non classés » dans l’organiseur d’un élément ou dans une action groupée pour retirer la collection.",
        "Examinez le contenu d’une sauvegarde et comparez-le à votre bibliothèque avant de choisir « Fusionner » ou « Remplacer la bibliothèque ». Restaurez en une fois plusieurs éléments sélectionnés dans la corbeille.",
      ] },
      { label: "Improved", notes: [
        "Capture et les éditeurs protègent les brouillons inachevés. Les actions groupées signalent les éléments sélectionnés masqués par vos filtres actuels, et la navigation mobile s’ouvre dans une boîte de dialogue dédiée.",
      ] },
    ],
    guides: [{ label: "Organiser avec des collections et des étiquettes", href: "/help/collections-and-tags" }],
  },
  {
    id: "2026-09-27-trash-and-search",
    date: "2026-09-27",
    title: "Une seconde chance pour les éléments supprimés",
    summary: "La corbeille rend la suppression réversible, et la recherche montre pourquoi un élément correspond.",
    sections: [
      { label: "New", notes: [
        "Les éléments supprimés vont dans la corbeille. Restaurez un élément si vous changez d’avis, ou supprimez définitivement ceux dont vous n’avez plus besoin. La suppression groupée suit le même processus de récupération.",
      ] },
      { label: "Improved", notes: [
        "La recherche surligne les mots correspondants et affiche des extraits du contenu enregistré, pour reconnaître plus facilement le bon résultat.",
      ] },
    ],
  },
  {
    id: "2026-09-26-capture-from-the-web",
    date: "2026-09-26",
    title: "Enregistrez la partie d’une page que vous voulez garder",
    summary: "Keepall Capture ajoute de nouvelles façons d’enregistrer et d’organiser sans quitter votre onglet.",
    sections: [
      { label: "New", notes: [
        "Faites un clic droit sur un lien, une image ou un passage sélectionné pour l’enregistrer. Le texte sélectionné devient une note sur le lien de sa source, et les images gardent leur adresse d’origine.",
        "Depuis la confirmation de l’extension, ouvrez un élément enregistré, annulez un enregistrement ou choisissez sa collection. Les paramètres de l’extension affichent le raccourci clavier attribué et proposent une vérification de la connexion.",
      ] },
      { label: "Improved", notes: [
        "Les modifications inachevées dans le panneau de capture sont conservées dans l’onglet actuel quand vous fermez et rouvrez le panneau. Des options de thème permettent à l’extension de suivre votre préférence.",
      ] },
    ],
    guides: [{ label: "Utiliser Keepall Capture", href: "/help/chrome-capture" }],
  },
  {
    id: "2026-09-24-larger-media-and-galleries",
    date: "2026-09-24",
    title: "Gardez des images plus grandes et des vidéos locales",
    summary: "Plus d’espace pour vos médias, et une navigation plus simple dans les galeries enregistrées.",
    sections: [
      { label: "Improved", notes: [
        "Enregistrez des images jusqu’à 20 MiB chacune et des vidéos locales jusqu’à 100 MiB. Les compteurs de galerie, la navigation avec les flèches et le zoom au clic facilitent l’exploration des éléments à plusieurs images.",
      ] },
      { label: "Fixed", notes: [
        "Quand la capture d’une image échoue, Keepall indique ce qui s’est passé au lieu de vous laisser un enregistrement incomplet.",
      ] },
    ],
    guides: [{ label: "Enregistrer des images et des vidéos", href: "/help/images-and-videos" }],
  },
  {
    id: "2026-09-22-markdown-and-storage-health",
    date: "2026-09-22",
    title: "Donnez un peu de structure à vos notes",
    summary: "Markdown, pages de notes complètes et une vue plus claire du stockage du navigateur.",
    sections: [
      { label: "New", notes: [
        "Choisissez Markdown pour les notes, y compris les notes sur les liens et les images. Prévisualisez les titres, les listes et la mise en valeur, puis ouvrez la page complète d’une note quand vous voulez plus de place pour lire.",
        "Paramètres indique l’espace de stockage utilisé dans le navigateur et si la protection du stockage persistant a été accordée.",
      ] },
      { label: "Improved", notes: [
        "Capture dispose d’un champ de note visible, et les images intégrées aux notes peuvent être consultées et supprimées pendant la modification. Les sauvegardes conservent le Markdown et ses médias enregistrés.",
      ] },
    ],
    guides: [{ label: "Comprendre le stockage du navigateur", href: "/help/storage-and-backups" }],
  },
  {
    id: "2026-08-28-bookmarks-and-image-folders",
    date: "2026-08-28",
    title: "Apportez ce que vous avez déjà trouvé",
    summary: "Importez les favoris du navigateur, des dossiers d’images ou une autre bibliothèque Keepall.",
    sections: [
      { label: "New", notes: [
        "Importez le fichier HTML des favoris d’un navigateur et utilisez ses dossiers pour organiser les liens. Importez un dossier d’images avec le suivi de la progression et une alerte sur l’espace de stockage.",
        "Fusionnez une sauvegarde Keepall avec la bibliothèque actuelle, ou remplacez la bibliothèque par le contenu de la sauvegarde.",
      ] },
      { label: "Improved", notes: [
        "Les grandes bibliothèques chargent les images au fil de la navigation et n’affichent que les éléments visibles. La navigation dans les dossiers et les importations répétées gèrent plus efficacement les grandes collections.",
      ] },
    ],
    guides: [{ label: "Importer votre bibliothèque", href: "/help/import" }],
  },
  {
    id: "2026-08-26-grid-list-and-bulk-organization",
    date: "2026-08-26",
    title: "Organisez un peu ou beaucoup",
    summary: "Parcourez en images, consultez une liste ou rangez plusieurs éléments à la fois.",
    sections: [
      { label: "New", notes: [
        "Passez de la grille à la liste, filtrez par type d’élément et sélectionnez plusieurs éléments pour changer leurs étiquettes ou leur collection en une fois.",
        "Épinglez les éléments importants dans une collection. Choisissez une collection et des étiquettes au moment d’enregistrer, ou laissez l’élément dans « Non classés » pour plus tard.",
      ] },
    ],
  },
  {
    id: "2026-08-21-library-backups",
    date: "2026-08-21",
    title: "Une sauvegarde à emporter avec vous",
    summary: "Exportez votre bibliothèque et restaurez-la dans un autre navigateur ou sur un autre appareil.",
    sections: [
      { label: "New", notes: [
        "Téléchargez une sauvegarde Keepall et restaurez la bibliothèque enregistrée en une seule opération. Votre bibliothèque reste sur votre appareil ; déplacer une sauvegarde donne à un autre navigateur sa propre copie.",
        "La recherche, la collection et le tri de la bibliothèque sont mémorisés dans l’adresse de la page : revenir à cette adresse rétablit la même vue.",
      ] },
    ],
    guides: [{ label: "Sauvegarder et restaurer", href: "/help/storage-and-backups#download" }],
  },
  {
    id: "2026-08-20-collections-tags-and-search",
    date: "2026-08-20",
    title: "Une place pour chaque élément",
    summary: "Les collections, les étiquettes et la recherche locale arrivent dans la bibliothèque.",
    sections: [
      { label: "New", notes: [
        "Regroupez les éléments enregistrés dans des collections et reliez-les avec des étiquettes. Recherchez dans les titres, le contenu des notes et les adresses des liens, sur votre appareil.",
      ] },
    ],
  },
  {
    id: "2026-08-19-quick-capture",
    date: "2026-08-19",
    title: "Capture rapide des liens et des notes",
    summary: "Une première façon d’enregistrer et de modifier, sans compte.",
    sections: [
      { label: "New", notes: [
        "Ouvrez la capture avec Alt/Option + K pour enregistrer des liens et des notes dans votre navigateur. Modifiez une note, le titre d’un lien ou une adresse après l’enregistrement.",
      ] },
    ],
  },
];
