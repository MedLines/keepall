import agentsSettingsImage from "../../../../public/help/agents-settings.webp";
import type { Guide } from "./guides";

/** The AI agents guide in French, section for section with ./agents-guide.ts. */
export const agentsGuide: Guide = {
  slug: "ai-agents", category: "Avec l’IA", title: "Utiliser Keepall avec des agents IA",
  summary: "Laissez Claude Code, Codex, OpenCode ou un autre agent rechercher dans votre bibliothèque et proposer comment l’organiser, ou donnez-lui un pack de contexte.", minutes: "4 min de lecture",
  sections: [
    {
      id: "connect",
      title: "Connecter un agent",
      paragraphs: [
        "Un agent connecté peut rechercher dans votre bibliothèque, lire des éléments en entier et regarder les images enregistrées. Selon ce que vous autorisez, il peut aussi ajouter des étiquettes et des notes, déplacer des éléments d’une collection à l’autre, renommer des collections, placer des éléments dans la corbeille et enregistrer de nouveaux liens, notes et fichiers.",
        "Les agents enregistrent les mêmes contenus que vous : des liens, des notes en texte brut ou en Markdown, des images et des galeries, des vidéos MP4 et WebM, des PDF et des fichiers Markdown ou texte, avec les mêmes limites de taille qu’Ajouter des fichiers. Les fichiers peuvent venir de l’ordinateur de l’agent ou d’une adresse web.",
        "Keepall prépare une seule étape de configuration pour chaque agent. L’agent exécute le connecteur de Keepall avec npx : Node.js 22 ou une version ultérieure doit donc être installé sur cet ordinateur. Vous n’avez rien d’autre à installer.",
      ],
      steps: [
        "Dans Keepall, ouvrez Paramètres, puis Agents.",
        "Sous Connecter un agent, choisissez Claude Code, Codex, OpenCode, Claude Desktop ou Un autre agent.",
        "Choisissez ce qu’il peut faire, puis sélectionnez Créer la configuration.",
        "Sélectionnez Copier, puis collez la configuration à l’endroit indiqué : dans un terminal, ou dans le fichier de paramètres de votre agent.",
        "Redémarrez l’agent et demandez-lui de faire une recherche dans Keepall.",
      ],
      note: "La configuration contient une clé d’accès à votre bibliothèque. Ne la partagez pas.",
      visual: { kind: "image", src: agentsSettingsImage.src, width: agentsSettingsImage.width, height: agentsSettingsImage.height, alt: "La section pour connecter un agent dans les paramètres de Keepall, avec le choix de l’agent, le choix de l’accès et le bouton pour créer la configuration", caption: "Choisissez l’agent et ce qu’il peut faire. Keepall prépare la configuration à coller." },
      links: [{ label: "Ouvrir les paramètres des agents", href: "/settings#agents-connect-heading" }],
    },
    {
      id: "access",
      title: "Choisir ce qu’un agent peut faire",
      paragraphs: [
        "Lecture seule permet à l’agent de rechercher et de lire votre bibliothèque, images comprises. Il ne peut rien modifier.",
        "Suggérer des modifications est le choix par défaut. Les modifications de l’agent attendent votre examen, et rien ne change tant que vous ne les appliquez pas.",
        "Apporter des modifications applique immédiatement les petites modifications. Celles qui touchent plus de 10 éléments attendent toujours votre examen.",
        "Vous pouvez changer l’accès d’un agent à tout moment sous Agents connectés.",
      ],
    },
    {
      id: "review",
      title: "Examiner les suggestions",
      paragraphs: [
        "Quand un agent suggère des modifications, Suggestions des agents affiche leur nombre dans la barre latérale. Avec Keepall Capture, l’icône de la barre d’outils l’affiche aussi.",
        "Suggestions des agents présente chaque élément concerné sous forme de carte, y compris les nouvelles notes et les nouveaux fichiers pas encore enregistrés. Ouvrez-en un pour voir l’élément et la raison donnée par l’agent. Acceptez la suggestion, changez d’abord la collection ou les étiquettes, ou passez à la suivante. Pour un nouvel élément, Enregistrer dans la bibliothèque l’enregistre, et Ne pas enregistrer le laisse de côté.",
      ],
      steps: [
        "Sélectionnez Suggestions des agents dans la barre latérale.",
        "Sélectionnez un élément, ou Examiner un par un.",
        "Acceptez, modifiez ou ignorez chaque suggestion.",
        "Ou choisissez Appliquer le reste comme suggéré, ou Refuser le reste.",
      ],
    },
    {
      id: "undo",
      title: "Annuler les modifications d’un agent",
      paragraphs: [
        "Keepall garde une copie de tout ce que modifie un agent. Modifications récentes, dans Paramètres, Agents, liste ce que chaque agent a fait, du plus récent au plus ancien.",
        "Annuler rétablit la copie gardée par Keepall. Ce que vous avez modifié depuis le passage de l’agent reste tel que vous l’avez laissé.",
        "Si les sauvegardes dans un dossier sont activées, Keepall enregistre une sauvegarde avant d’appliquer des suggestions.",
      ],
      links: [{ label: "Configurer les sauvegardes dans un dossier", href: "/help/storage-and-backups" }],
    },
    {
      id: "reach",
      title: "Quand un agent peut joindre votre bibliothèque",
      paragraphs: [
        "Votre bibliothèque se trouve dans votre navigateur : c’est donc le navigateur qui répond à l’agent. Si Keepall Capture est installée, les agents joignent votre bibliothèque tant que Chrome est ouvert. Sinon, gardez un onglet Keepall ouvert.",
        "Si l’agent indique qu’il ne peut pas joindre Keepall, ouvrez Keepall dans Chrome et posez-lui de nouveau la question.",
      ],
      links: [{ label: "Installer Keepall Capture", href: "/help/chrome-capture" }],
    },
    {
      id: "privacy",
      title: "Ce que reçoivent le relais et l’agent",
      paragraphs: [
        "Les requêtes et les réponses sont chiffrées de bout en bout entre votre navigateur et l’ordinateur de l’agent. Le relais de Keepall les transmet sans pouvoir les lire.",
        "Ce que lit un agent quitte votre navigateur. L’agent l’envoie en général à son fournisseur d’IA, selon les pratiques de confidentialité de ce fournisseur.",
        "Pour révoquer la clé d’un agent, sélectionnez Déconnecter sous Agents connectés.",
      ],
      links: [{ label: "Détails de confidentialité", href: "/privacy#agents" }],
    },
    {
      id: "context-pack",
      title: "Exporter plutôt un pack de contexte",
      paragraphs: [
        "Un pack de contexte est un fichier ZIP qu’un agent peut lire, sans connexion. Il contient une fiche Markdown pour chaque élément, un manifeste et, si vous le souhaitez, les fichiers d’origine.",
        "Exportez les résultats actuels avec Exporter dans la barre d’outils de la bibliothèque, ou exportez les éléments sélectionnés depuis la barre de sélection. Avant le téléchargement, vous voyez le nombre d’éléments et une estimation de la taille du texte.",
      ],
      steps: [
        "Affichez les éléments voulus avec une recherche ou un filtre, ou sélectionnez-les.",
        "Sélectionnez Exporter, nommez le pack et choisissez Inclure les fichiers ou Texte uniquement.",
        "Décompressez-le dans votre projet, par exemple dans references/.",
        "Copiez la ligne proposée par Keepall dans le fichier AGENTS.md de votre projet, pour que les agents sachent où chercher.",
      ],
    },
  ],
  action: { label: "Connecter un agent", href: "/settings#agents-connect-heading" },
};
