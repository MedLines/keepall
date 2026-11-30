import type { CatalogueOf } from "../en";
import type { siteDesignFoundationsMessages as english } from "../en/site-design-foundations";

/** French text for ../en/site-design-foundations.ts, key for key. The design site renders in English for now. */
export const siteDesignFoundationsMessages: CatalogueOf<typeof english> = {
  brand: {
    lede: "Le symbole et le logotype Keepall, tels que l’app et le site les dessinent.",
    wordmark: "keepall",
    sections: {
      wordmark: { title: "Logotype", description: "Le symbole à côté du nom, en Inter Semibold minuscule et en approche serrée. Les en-têtes du site affichent le symbole à 32 px." },
      mark: { title: "Symbole", description: "Trois couches empilées. Quand le lien qui l’entoure est survolé ou a le focus, les couches du haut et du bas s’écartent de 3 px." },
      appIcons: { title: "Icônes de l’app", description: "Les icônes que liste le manifeste d’installation. L’icône masquable repose sur un fond sombre qui laisse de la marge pour le recadrage de la plateforme." },
      colors: { title: "Couleurs du symbole", description: "Le remplissage de chaque couche, lu dans les fichiers SVG du symbole." },
    },
    anyIcon: "Tout usage · {size}",
    maskableIcon: "Masquable · {size}",
    layers: {
      bottom: "Couche du bas",
      middle: "Couche du milieu",
      top: "Couche du haut",
    },
  },
  radius: {
    lede: "Les rayons d’angle grandissent des petits contrôles jusqu’au panneau de la bibliothèque. Boutons, éléments de menu et interrupteurs sont des pilules et n’en prennent aucun.",
    sections: {
      scale: { title: "Échelle", description: "Chaque jeton de rayon, du plus petit au plus grand." },
      shape: { title: "Forme des angles", description: "Là où le navigateur prend en charge corner-shape, les angles sont adoucis plutôt que ronds. Les autres navigateurs dessinent des angles ronds." },
    },
    tokens: {
      "control-xs": "Contrôle très petit",
      "control-sm": "Petit contrôle",
      "control-md": "Contrôle moyen",
      "control-lg": "Grand contrôle",
      "control-xl": "Très grand contrôle",
      input: "Champ",
      panel: "Panneau",
      "library-panel": "Panneau de la bibliothèque",
      card: "Carte",
    },
    withCornerShape: "Avec forme d’angle",
    withoutCornerShape: "Sans",
    shapes: {
      control: "Pilules : boutons, éléments de menu, interrupteurs et lignes de la barre latérale",
      panel: "Panneaux : le panneau de la bibliothèque, les cartes et leurs médias",
    },
  },
  shadows: {
    lede: "Les ombres détachent une surface du fond. La couleur de chaque couche est un jeton par thème, plus profonde dans le thème sombre.",
    sections: {
      elevation: { title: "Élévation", description: "Chaque jeton d’ombre sur une surface, dans le thème clair et dans le thème sombre." },
    },
    tokens: {
      edge: "Bord",
      "thumbnail-edge": "Bord de vignette",
      card: "Carte",
      "action-primary": "Action principale",
      "action-primary-hover": "Action principale au survol",
      panel: "Panneau",
      menu: "Menu",
      inspect: "Inspecteur",
      image: "Image",
    },
  },
  motion: {
    lede: "Des ressorts pour ce qui s’ouvre et se ferme, des durées courtes pour les appuis et les apparitions. Avec les animations réduites, les éléments apparaissent en fondu sur place au lieu de bouger.",
    sections: {
      tiers: { title: "Niveaux de ressort", description: "Les trois ressorts de uiMotion. Chacun se ferme plus vite qu’il ne s’ouvre. Lire fait avancer un niveau, et une seconde fois le fait revenir." },
      timings: { title: "Durées", description: "Des durées fixes pour les transitions CSS hors des niveaux de ressort." },
      easing: { title: "Accélération", description: "La courbe commune des transitions CSS." },
    },
    tiers: {
      fast: { name: "Rapide", use: "Menus et fenêtres contextuelles", play: "Lire rapide" },
      moderate: { name: "Modéré", use: "Tiroirs", play: "Lire modéré" },
      slow: { name: "Lent", use: "Dialogues", play: "Lire lent" },
    },
    tierDetail: "{enter} ms à l’entrée · {exit} ms à la sortie · rebond {bounce}",
    durations: {
      quick: "Rapide : appuis et fondus courts",
      glide: "Glissé : indicateurs et apparitions",
      flourish: "Envolée : logo, illustrations de dossier et réglages",
    },
    delays: {
      placeholder: "Délai d’attente : avant qu’un espace de chargement s’affiche",
    },
    easings: {
      standard: "Standard",
    },
  },
  icons: {
    lede: "Des glyphes Hugeicons, chacun enveloppé dans un composant nommé pour que l’ensemble reste fermé. Un glyphe manquant s’ajoute à l’ensemble, jamais importé directement de Hugeicons.",
    sections: {
      set: { title: "L’ensemble", description: "Chaque icône s’affiche à {size} px avec un trait de {stroke} et reste cachée aux technologies d’assistance : c’est le contrôle autour qui porte le nom." },
      direction: { title: "De droite à gauche", description: "Les icônes qui pointent le long de la ligne se retournent dans une mise en page de droite à gauche. Les autres gardent leur sens, dont lecture, retour arrière et la flèche de lien externe." },
      files: { title: "Types de fichiers", description: "Les types de fichiers ont leur propre icône, dessinée par format." },
    },
    mirrors: "Se retourne",
    leftToRight: "De gauche à droite",
    rightToLeft: "De droite à gauche",
    documentIconLink: "Voir Icône de document",
  },
  type: {
    lede: "Inter pour tout, avec une police arabe du système pour l’écriture arabe. Onze tailles et trois graisses couvrent l’interface.",
    sections: {
      families: { title: "Familles", description: "Chaque famille avec sa pile complète, premier choix en tête." },
      scale: { title: "Échelle", description: "Chaque taille de l’interface, de la plus petite à la plus grande. Les contenus de lecture longs gardent leur propre échelle relative." },
      weights: { title: "Graisses", description: "Normale pour le texte, moyenne pour les libellés et les titres de ligne, demi-grasse pour les titres." },
      tracking: { title: "Approche", description: "L’espacement des lettres pour les titres et les petits libellés en capitales." },
    },
    families: {
      sans: "Sans",
      mono: "Mono",
    },
    specimen: "Aa",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789",
    arabicSample: "مكتبة شخصية لكل ما تحفظه",
    sample: "Gardez les liens, notes et fichiers qui valent d’être retrouvés.",
    steps: {
      "2xs": "Libellés de groupe et raccourcis",
      meta: "Compteurs et code en ligne",
      xs: "Légendes, détails et badges",
      compact: "Détails de panneau",
      sm: "Texte et contrôles",
      md: "Champs de recherche",
      base: "Grands boutons et titres d’élément",
      xl: "Titres de dialogue",
      heading: "Titres de page",
      "2xl": "Titre de la bibliothèque sur téléphone",
      display: "Titre de la bibliothèque sur grand écran",
    },
    weights: {
      normal: "Normale",
      medium: "Moyenne",
      semibold: "Demi-grasse",
    },
    tracking: {
      heading: "Titres",
      eyebrow: "Surtitres",
    },
    trackingSample: "Liste de lecture",
  },
};
