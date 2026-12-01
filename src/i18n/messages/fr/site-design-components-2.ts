import type { CatalogueOf } from "../en";
import type { siteDesignComponentsTwo as english } from "../en/site-design-components-2";

/** French text for ../en/site-design-components-2.ts, key for key. The design site renders in English for now. */
export const siteDesignComponentsTwo: CatalogueOf<typeof english> = {
  usage: {
    title: "Quand l’utiliser",
    description: "La place de cet élément, et vers quoi se tourner quand il ne convient pas.",
    use: "À utiliser pour",
    instead: "Utiliser autre chose",
  },
  samples: {
    note: "Vérifier l’heure de la basse mer avant de partir. Prendre la lampe rouge et le petit guide de terrain.\nSe garer près de la station de sauvetage ; le chemin est inondé à marée haute.\nSoulever les pierres lentement et remettre chacune comme elle était.\nLes anémones se ferment au toucher, alors les observer d’en haut.\nRentrer par le sentier côtier si la plage est coupée.\nNoter ce qu’on a trouvé avant de l’oublier.\nLa prochaine fois : les flaques après le deuxième cap.",
    markdown: "## Liste d’affaires\n\n**À prendre :** des bottes, le guide de terrain et une lampe rouge.\n\n- Consulter l’annuaire des marées la veille.\n- Partir une heure avant la basse mer.\n- Prévoir une serviette et une paire de chaussettes sèches.\n\n## Sur l’estran\n\nSoulever les pierres lentement et remettre chacune comme elle était, les algues toujours dessus. Les anémones se ferment au toucher, alors les observer d’en haut, la lumière dans le dos.\n\n## Après\n\nNoter ce qu’on a trouvé avant de l’oublier, et marquer les flaques sur la carte pour la prochaine fois.",
    shortNote: "Prendre la lampe rouge.",
    title: "Guide des flaques de marée pour débutants",
    collectionOne: "À lire",
    collectionTwo: "Recettes de semaine",
    collectionThree: "Escapades du week-end",
    tagOne: "côte",
    tagTwo: "week-end",
    caption: "Flaque rocheuse à basse mer, avec des anémones le long du bord gauche et un crabe sous le rebord. Prise sur le chemin après la station de sauvetage, une heure avant que la marée tourne. La lumière était plate, donc les couleurs sont proches de ce qu’on voyait.",
  },
  unused: {
    title: "Pas encore utilisé dans l’application",
    description: "Le composant les prend en charge, mais aucun écran de l’application ne s’en sert.",
  },
  scrollArea: {
    lede: "Une zone défilante avec la fine barre de défilement superposée de Keepall, à la place de celle du navigateur. Sur écran tactile, elle défile nativement.",
    use: "Le corps des tiroirs, dialogues et panneaux, et la liste dans la fenêtre d’un Select.",
    instead: "ScrollPanel quand le code a besoin de l’élément viewport. Dans un menu d’actions, une zone native à la barre masquée, avec un bord estompé.",
    sections: {
      inApp: { title: "Dans l’application", description: "Au repos, la barre est fine et discrète ; elle apparaît quand on défile ou survole, et s’élargit sous le pointeur. scroll-fade estompe le bord sous lequel le contenu défile ; quand tout tient, aucune piste n’est dessinée." },
    },
    captions: {
      notePreview: "Éditeur de notes · Aperçu Markdown",
      shortNote: "Éditeur de notes · Aperçu d’une note courte",
      reviewChoices: "Examen de « Non classés » · Choix de collection",
      both: "Deux directions",
    },
  },
  scrollPanel: {
    lede: "Une ScrollArea qui donne accès à son vrai élément viewport, pour les listes virtualisées, la position de lecture et les visionneuses.",
    use: "Listes virtualisées, position de lecture mémorisée et visionneuses, quand le code lit ou fait défiler le viewport.",
    instead: "ScrollArea quand rien ne lit le viewport.",
    sections: {
      inApp: { title: "Dans l’application", description: "Un panneau qui remplit l’espace à côté d’autres éléments prend flex min-h-0 flex-1 sur la racine et sur le viewport, avec scroll-fade et overscroll-contain sur le viewport." },
    },
    captions: {
      previewNote: "Aperçu rapide · Note",
      previewCaption: "Aperçu rapide · Légende sous une image",
      pdfPage: "Visionneuse de documents · Page PDF agrandie",
      horizontal: "Horizontal seulement",
    },
    pageLabel: "Page {number, number}",
  },
  scrollTextarea: {
    lede: "Une saisie de texte sur plusieurs lignes qui défile dans la piste de défilement commune, avec l’édition, la sélection et le défilement du curseur natifs.",
    use: "Notes, descriptions et tout texte de plus d’une ligne.",
    instead: "TextField pour une seule ligne.",
    sections: {
      inApp: { title: "Dans l’application", description: "Sa hauteur vient de la mise en page, pas d’une taille. L’aspect de champ vient de ui-field et des marges, comme dans chaque dialogue." },
    },
    captions: {
      editItem: "Dialogue de modification de l’élément · Notes",
      noteEditor: "Éditeur de notes · Modification d’une note",
      captureNote: "Tiroir de capture · Note sur un lien, vide",
      documentSaving: "Dialogue de modification du document · Ma note pendant l’enregistrement",
    },
  },
  segmentedControl: {
    lede: "Un interrupteur à deux choix dont un côté est toujours actif, pour des modes d’affichage comme grille ou liste, et édition ou aperçu.",
    use: "Un mode d’affichage avec exactement deux choix.",
    instead: "Button pour une action, Select pour trois choix ou plus, et Tabs quand chaque choix a son propre panneau.",
    sections: {
      inApp: { title: "Dans l’application", description: "La variante icône mesure 44 px, avec une info-bulle sur chaque choix. La variante texte suit --viewer-control-size : 44 px sur les pages d’élément et 36 px dans l’Aperçu rapide. Désactivée pendant le chargement d’un document." },
    },
    captions: {
      layout: "Barre supérieure de la bibliothèque · Grille ou liste",
      noteControls: "Éditeur de notes · Format, et édition ou aperçu",
      pdfPage: "PDF sur la page d’un élément · Pages ou défilement",
      pdfPreview: "PDF dans l’Aperçu rapide · Contrôles de 36 px",
      pdfLoading: "PDF sur la page d’un élément · Pendant le chargement du document",
    },
  },
  select: {
    lede: "Le Select de Base UI sur la surface de menu commune, pour choisir une valeur dans une liste. Dans l’application, il prend la forme de ShellTopMenu.",
    use: "Choisir une valeur, comme un ordre de tri ou une langue.",
    instead: "ShellTopMenu pour une liste déroulante de la barre supérieure ou des paramètres, construite sur Select. Menu quand les entrées lancent des actions.",
    sections: {
      inApp: { title: "Dans l’application", description: "ShellTopMenu tel que chaque écran l’affiche. Ouvrez-en un pour voir la surface de menu, la surbrillance qui glisse et la coche sur la valeur choisie." },
      held: { title: "Maintenu ouvert", description: "Les éléments Select du menu de tri maintenus ouverts dans la page. ShellTopMenu lui-même est modal, il ne peut donc pas rester ouvert sur place." },
    },
    captions: {
      sort: "Barre supérieure de la bibliothèque · Tri",
      columns: "Barre supérieure de la bibliothèque · Colonnes en vue liste",
      typeFilter: "Barre supérieure de la bibliothèque · Filtre par type",
      held: "Barre supérieure de la bibliothèque · Tri, ouvert",
      sm: "Déclencheur sm · 32 px",
    },
  },
  sideDrawer: {
    lede: "Un panneau qui glisse depuis un bord, avec un en-tête titré et un bouton de fermeture, pour les parcours de capture et de rangement.",
    use: "Capturer et ranger, quand la page derrière reste visible.",
    instead: "ModalDialog pour une tâche centrée. Les éléments de Drawer seulement quand cet en-tête ne convient pas.",
    sections: {
      live: { title: "En direct", description: "Le tiroir d’organisation, ouvert depuis l’un ou l’autre bord. Son corps défile dans une ScrollArea et Terminé le ferme ; l’arrière-plan et Échap aussi." },
      held: { title: "Maintenu ouvert", description: "La composition du tiroir d’organisation maintenue ouverte dans la page. Pendant l’enregistrement d’une modification, son bouton de fermeture et Terminé sont désactivés." },
    },
    captions: {
      right: "Tiroir d’organisation · Depuis la droite",
      left: "Tiroir d’organisation · Depuis la gauche, comme dans les mises en page de droite à gauche",
      held: "Tiroir d’organisation",
      saving: "Tiroir d’organisation · Pendant l’enregistrement",
    },
    open: "Organiser",
  },
  tabs: {
    lede: "Les Tabs de Base UI pour changer de panneau sur place, comme le font les sections des Paramètres.",
    use: "Les sections d’une même surface qui ont chacune leur panneau, comme les Paramètres.",
    instead: "SegmentedControl pour basculer entre deux vues sans panneaux.",
    sections: {
      inApp: { title: "Dans l’application", description: "Les sections des Paramètres : empilées à côté du panneau à partir des écrans moyens, une rangée de libellés sans icônes sur téléphone. Les flèches passent d’un onglet à l’autre et ouvrent leurs panneaux." },
    },
    captions: {
      vertical: "Paramètres · À partir des écrans moyens",
      horizontal: "Paramètres · Sur téléphone",
    },
    panel: "Le panneau {section} s’affiche ici.",
  },
  textField: {
    lede: "Un champ d’une ligne avec libellé, pour les dialogues et les formulaires. Son libellé visible est aussi son nom accessible.",
    use: "Une ligne de texte dans un dialogue ou un formulaire : un nom, un titre, un lien.",
    instead: "ScrollTextarea pour plusieurs lignes. Les classes de champ de fieldClassName pour un champ nu dont le libellé est ailleurs, comme le champ de recherche.",
    sections: {
      inApp: { title: "Dans l’application", description: "Chaque TextField de l’application est en lg, 44 px, avec son libellé au-dessus, dans un dialogue. Une aide se place sous le champ ; TextField n’a pas d’état d’erreur, c’est donc le dialogue qui dit ce qui ne va pas." },
      bare: { title: "Champ nu", description: "Le champ de recherche de la bibliothèque est un champ nu sur les mêmes classes, avec son libellé masqué et une icône à l’intérieur." },
    },
    captions: {
      editTitle: "Dialogue de modification de l’élément · Titre",
      linkUrl: "Dialogue de modification du lien · URL laissée vide",
      packName: "Dialogue Exporter pour un agent IA · Nom du pack",
      documentSaving: "Dialogue de modification du document · Titre pendant l’enregistrement",
      search: "Barre supérieure de la bibliothèque · Recherche",
      sizes: "sm 32 px et md 36 px",
    },
    samplePack: "Lectures du week-end",
    sampleFile: "weekend-reading.zip",
    sampleDocument: "Liste d’affaires",
    sizeSm: "Petit champ",
    sizeMd: "Champ moyen",
  },
  toaster: {
    lede: "De courtes notifications envoyées par toast(), affichées par le Toaster monté une fois à la racine. Les pages du site comme Contact s’en servent.",
    use: "Confirmer une action sur une page du site, comme un message envoyé.",
    instead: "Dans la bibliothèque, les annulations et les avis d’état vont dans l’emplacement d’avis de la barre supérieure, jamais dans une notification.",
    sections: {
      live: { title: "En direct", description: "La seule notification de l’application : le succès du formulaire de contact après l’envoi d’un message. Elle apparaît dans le coin inférieur, en fin de ligne, et repart d’elle-même." },
      held: { title: "Maintenu ouvert", description: "La même notification maintenue ouverte dans la page, dans un second Toaster avec son propre identifiant." },
    },
    captions: {
      live: "Formulaire de contact · Après l’envoi",
      held: "Formulaire de contact · Message envoyé",
      unused: "Un avis simple et une erreur",
    },
    send: "Afficher l’avis d’envoi",
    plain: "Afficher un avis",
    error: "Afficher une erreur",
    plainMessage: "Enregistré dans Keepall",
    errorMessage: "Impossible de joindre notes.example",
  },
  tooltip: {
    lede: "Une aide au survol et au focus autour d’un contrôle, le plus souvent un bouton icône. Jamais un title natif.",
    use: "Nommer un contrôle à icône seule, ou y ajouter un raccourci ou un détail.",
    instead: "TooltipContent avec TooltipPrimitive quand le déclencheur est lui-même un élément Base UI, comme le déclencheur d’un Select.",
    sections: {
      held: { title: "Maintenu ouvert", description: "De vraies info-bulles maintenues ouvertes dans la page. bottom est la position par défaut ; les cartes utilisent top et la barre latérale réduite inline-end, jamais left ni right, pour que l’aide se reflète dans les mises en page de droite à gauche." },
      live: { title: "En direct", description: "Survolez un contrôle ou donnez-lui le focus. Les aides de la barre d’outils s’ouvrent après 350 ms, les détails des cartes après 100 ms ; une rangée de pastilles de couleur partage un seul TooltipProvider, pour que passer de l’une à l’autre n’attende pas à nouveau." },
    },
    captions: {
      expand: "Barre supérieure de la bibliothèque · Développer la barre latérale",
      preview: "Barre supérieure de la bibliothèque · Aperçu, avec son raccourci",
      collection: "Carte de la bibliothèque · Nom de la collection",
      sidebar: "Barre latérale réduite · Nom de la destination",
      theme: "Barre supérieure de la bibliothèque · Thème",
      undo: "Avis d’annulation · Ignorer",
      metadata: "Carte de la bibliothèque · Collection et étiquettes",
      palette: "Outils d’image · Couleurs",
      inlineStart: "inline-start",
    },
  },
};
