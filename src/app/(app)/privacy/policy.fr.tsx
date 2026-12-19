import Link from "next/link";
import type { SitePath } from "../../website-routes";

/** The privacy policy's French text, section for section with ./policy.tsx. */
export function PrivacyPolicyFr({ path }: { path: SitePath }) {
  return (
    <>
      <time className="kw-date" dateTime="2026-12-19">Dernière mise à jour : 19 décembre 2026</time>

      <section id="local-library" aria-labelledby="local-library-title">
        <h2 id="local-library-title">Où se trouve votre bibliothèque</h2>
        <p>Keepall stocke vos liens, notes, articles enregistrés, images, vidéos, documents, collections et étiquettes dans IndexedDB, la base de données locale de votre navigateur. La recherche, l’importation de fichiers et les modifications s’effectuent sur cet appareil. Certaines préférences d’apparence et d’interface utilisent aussi le stockage local du navigateur.</p>
        <p>Vous n’avez pas besoin de compte Keepall. Keepall n’envoie pas votre bibliothèque vers un compte cloud et ne la synchronise pas automatiquement entre vos appareils.</p>
        <p>Chaque profil de navigateur et chaque appareil a sa propre bibliothèque. Le stockage du navigateur est aussi lié à une adresse de site précise, protocole, nom d’hôte et port compris. Une autre adresse de Keepall peut ouvrir une bibliothèque distincte. Sur iPhone et iPad, l’app de l’écran d’accueil a un stockage distinct de celui de Safari. Utilisez une sauvegarde pour transférer vos éléments enregistrés de l’un à l’autre.</p>
      </section>

      <section id="network" aria-labelledby="network-title">
        <h2 id="network-title">Aperçus de liens et capture d’articles</h2>
        <p>Lorsque vous êtes en ligne, Keepall peut envoyer l’URL d’un lien enregistré à son service d’aperçu pour récupérer un titre, une description et une image de couverture. Le service envoie une requête au site web lié et peut demander une image à l’hôte qui l’héberge. Les images d’aperçu téléchargées sont stockées dans votre bibliothèque locale.</p>
        <p>Lorsque vous choisissez Enregistrer pour lire hors ligne ou Mettre à jour l’article enregistré, l’URL de ce lien est envoyée au serveur de Keepall. Le serveur demande la page publique et les images d’article prises en charge, puis renvoie une copie lisible destinée au stockage local. Il ne se connecte pas au site web et n’utilise pas les cookies de votre navigateur.</p>
        <p>Ces requêtes communiquent l’URL, y compris toute information contenue dans son chemin ou sa chaîne de requête, au service de Keepall et aux hôtes sollicités. Vos notes personnelles, collections, étiquettes et autres éléments de la bibliothèque n’y sont pas inclus. Un lien est enregistré même si son aperçu est indisponible. La lecture d’un article enregistré utilise la copie locale.</p>
      </section>

      <section id="remote-media" aria-labelledby="remote-media-title">
        <h2 id="remote-media-title">Icônes de sites et autres requêtes distantes</h2>
        <p>Lorsqu’un lien n’a pas d’image d’aperçu enregistrée localement, Keepall peut charger l’icône de son site depuis le service de favicons de Google. Cette requête inclut le nom d’hôte du lien enregistré. Si l’icône ne peut pas être chargée, Keepall peut demander le favicon du site lui-même. Ces hôtes reçoivent des requêtes de navigateur ordinaires.</p>
        <p>Ouvrir un lien source vous fait consulter le site d’origine, soumis aux pratiques de confidentialité de ce site. Enregistrer une image web avec Keepall Capture demande les données de l’image à son hôte. Les fichiers importés, les médias enregistrés localement et les images des articles enregistrés s’ouvrent depuis le stockage du navigateur. Les images Markdown qui pointent vers des sites distants ne se chargent pas dans les notes ni dans les documents importés.</p>
        <p>L’extension Chrome a ses propres autorisations et son propre stockage temporaire des captures. Pour ces actions, consultez les <Link href={path("/extension-privacy")}>informations de confidentialité de Keepall Capture</Link>.</p>
      </section>

      <section id="agents" aria-labelledby="agents-title">
        <h2 id="agents-title">Agents d’IA que vous connectez</h2>
        <p>L’accès des agents est désactivé tant que vous n’avez pas connecté d’agent dans <Link href="/settings#agents-connect-heading">Paramètres</Link>. Un agent connecté, comme Claude Code, Codex ou OpenCode, accède à votre bibliothèque par le relais de Keepall, un petit service hébergé sur Cloudflare. Tant que Keepall ou son extension sont ouverts, votre navigateur maintient une connexion avec le relais et répond à l’agent à partir de votre bibliothèque locale.</p>
        <p>Les requêtes et les réponses sont chiffrées de bout en bout entre votre navigateur et l’ordinateur de l’agent, avec une clé créée lorsque vous le connectez. Le relais transmet des messages chiffrés et ne peut pas les lire. Il voit un identifiant de canal aléatoire, la taille et la chronologie des messages ainsi que les adresses réseau des deux parties, et ne conserve aucun message. Cloudflare peut journaliser les requêtes selon ses propres politiques.</p>
        <p>Ce qu’un agent lit quitte votre navigateur. Le programme de l’agent le déchiffre sur son ordinateur et l’envoie généralement à son fournisseur d’IA, comme Anthropic ou OpenAI, selon les pratiques de confidentialité de ce fournisseur. Choisissez ce que chaque agent peut faire : lecture seule, suggestion de modifications que vous examinerez, ou petites modifications apportées directement. Keepall consigne chaque modification d’un agent avec une copie de ce qu’elle a remplacé, pour que vous puissiez l’annuler. Si un dossier de sauvegarde est défini, approuver des suggestions enregistre d’abord une sauvegarde. Déconnectez un agent dans Paramètres pour révoquer sa clé.</p>
      </section>

      <section id="hosting" aria-labelledby="hosting-title">
        <h2 id="hosting-title">Hébergement et mesure d’audience</h2>
        <p>Keepall est hébergé sur Vercel. Le chargement du site et l’utilisation de ses services d’aperçu ou d’articles génèrent des requêtes réseau qui peuvent produire des journaux d’hébergement. L’app intègre Vercel Web Analytics pour obtenir des informations agrégées sur les visites et les pages vues.</p>
        <p>L’app utilise aussi PostHog pour mesurer l’usage de Keepall : l’ouverture de la fenêtre d’enregistrement, l’enregistrement ou l’import d’éléments et leur provenance, l’ajout des exemples, les recherches et les éléments ouverts, les sauvegardes, les vérifications des modifications d’agents, l’installation de l’app et les clics vers le Chrome Web Store, ainsi qu’un décompte quotidien des éléments, collections, tags et agents connectés. Ces événements ne contiennent que des types, des nombres et des résultats. Ils ne contiennent jamais de titres, de liens, de notes, de fichiers, de noms de collections ou de tags, ni de termes de recherche. Les adresses des pages sont envoyées sans leurs termes de recherche, et les identifiants des éléments sont retirés. Ces événements passent par keepall.app avant d’arriver chez PostHog, dans l’UE. PostHog conserve un identifiant anonyme dans ce navigateur au lieu d’un cookie, et respecte le signal Do Not Track. Vous pouvez désactiver ces événements pour ce navigateur dans <Link href="/settings#usage-stats-heading">Paramètres</Link>.</p>
        <p>Keepall n’envoie ni vos notes, ni vos fichiers enregistrés, ni la base de données de votre bibliothèque aux outils de mesure d’audience, et n’utilise pas le contenu enregistré de votre bibliothèque à des fins publicitaires. Les services réseau reçoivent néanmoins les requêtes décrites ci-dessus.</p>
      </section>

      <section id="deletion" aria-labelledby="deletion-title">
        <h2 id="deletion-title">Suppression et limites du stockage du navigateur</h2>
        <p>Supprimer un élément le place dans la corbeille. Supprimez-le définitivement depuis la corbeille ou videz la corbeille pour le retirer de la bibliothèque actuelle. Les copies présentes dans les sauvegardes existantes subsistent jusqu’à ce que vous supprimiez ces fichiers de sauvegarde.</p>
        <p>Effacer les données du site de Keepall supprime la bibliothèque locale et ses paramètres. Les navigateurs peuvent aussi supprimer des données stockées selon leurs règles de nettoyage ou lorsque l’espace de l’appareil vient à manquer. Keepall demande la protection du stockage persistant, mais c’est votre navigateur qui décide de l’accorder ou non. Cette protection ne vous empêche pas d’effacer les données du site.</p>
        <p>Keepall ne conserve aucune copie de votre bibliothèque sur un serveur : il ne peut donc pas la restaurer pour vous. Évitez la navigation privée pour les éléments que vous voulez conserver, et <Link href={path("/help/storage-and-backups")}>gardez une sauvegarde à part</Link>.</p>
      </section>

      <section id="backups" aria-labelledby="backups-title">
        <h2 id="backups-title">Des sauvegardes sous votre contrôle</h2>
        <p>Exporter une sauvegarde, dans <Link href="/settings#backup-heading">Paramètres</Link>, télécharge un fichier .keepall.zip qui contient les données de la bibliothèque et les fichiers enregistrés, y compris les articles enregistrés et les éléments de la corbeille. L’importer dans un autre navigateur ou sur un autre appareil y transfère une copie. Les deux bibliothèques ne sont pas pour autant reliées ni synchronisées.</p>
        <p>Les sauvegardes dans un dossier sont facultatives. Elles nécessitent un navigateur qui permet l’accès aux dossiers, ainsi que votre autorisation d’écrire dans le dossier choisi. Tant que Keepall est ouvert, les données modifiées de la bibliothèque sont sauvegardées environ toutes les 30 minutes. Un onglet inactif, une autorisation perdue ou un appareil en veille peut retarder une sauvegarde. Keepall conserve les trois dernières sauvegardes vérifiées de cette bibliothèque. Désactiver les sauvegardes dans un dossier laisse en place les sauvegardes déjà terminées.</p>
        <p>Les sauvegardes ne sont ni protégées par mot de passe ni chiffrées par Keepall. Toute personne ayant accès à un fichier de sauvegarde peut en lire le contenu. Si vous choisissez un dossier géré par un autre service de stockage ou de synchronisation, ce service peut copier les fichiers selon ses propres paramètres et pratiques de confidentialité. Conservez une copie ailleurs si vous devez vous prémunir contre la perte de cet appareil.</p>
      </section>

      <section id="offline" aria-labelledby="offline-title">
        <h2 id="offline-title">L’accès hors ligne a ses limites</h2>
        <p>Ouvrez d’abord Keepall en ligne pour que le navigateur puisse mettre l’app en cache. Tant que ces fichiers et votre bibliothèque restent disponibles, vous pouvez parcourir, rechercher, modifier et lire hors ligne le contenu enregistré localement. Une première visite ou une page qui n’est pas en cache nécessite une connexion.</p>
        <p>Les sites d’origine, les nouveaux aperçus, la capture et la mise à jour d’articles, ainsi que le téléchargement d’images web nécessitent Internet. Consultez le <Link href={path("/help/offline")}>guide du mode hors ligne</Link> pour connaître les étapes de préparation et de récupération.</p>
      </section>

      <section id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">Messages de contact</h2>
        <p>Le <Link href={path("/contact")}>formulaire de contact</Link> vous permet d’écrire une demande d’assistance, de signaler un bug ou de suggérer une amélioration. Lorsque l’envoi d’e-mails est disponible et que vous choisissez Envoyer le message, votre nom, votre adresse e-mail de réponse, le sujet, le message et les éventuels détails du bug que vous saisissez sont transmis au serveur de Keepall, à Resend et à la boîte de réception de l’assistance, afin que nous puissions répondre.</p>
        <p>Le formulaire ne joint ni votre bibliothèque, ni vos fichiers enregistrés, ni les données de votre navigateur. Keepall conserve les champs envoyés, l’heure d’envoi et l’état de la notification par e-mail dans sa base de données d’assistance jusqu’à leur suppression manuelle. Les notifications par e-mail sont également conservées chez le fournisseur d’e-mail et dans la boîte de réception de l’assistance, selon leurs propres politiques de conservation. Omettez tout contenu sensible de votre bibliothèque et n’incluez jamais de fichier de sauvegarde.</p>
        <p>Pour limiter les envois indésirables, Keepall autorise jusqu’à trois messages par heure par adresse e-mail et adresse réseau. Le limiteur stocke des hachages à clé secrète de l’adresse e-mail et de l’adresse réseau, plutôt que les adresses réseau en clair. Les enregistrements inactifs du limiteur datant de plus de deux jours sont supprimés lorsqu’un état de notification est enregistré ; en l’absence de nouvel envoi, ce nettoyage est différé. Les hébergeurs peuvent, de leur côté, journaliser les adresses des requêtes.</p>
        <p>Si l’envoi d’e-mails n’est pas disponible, le formulaire vous en informe avant l’envoi. Copier le rapport place le texte dans votre presse-papiers. Ouvrir la solution de secours GitHub envoie les détails du rapport à GitHub pour préparer un ticket, sans votre nom ni votre adresse e-mail. C’est vous qui décidez de le publier ou non. Les tickets GitHub sont publics.</p>
      </section>
    </>
  );
}
