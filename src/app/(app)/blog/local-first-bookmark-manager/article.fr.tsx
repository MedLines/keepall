import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import backupImage from "../../../../../public/marketing/app-backup.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Un gestionnaire de favoris qui garde votre bibliothèque sur votre appareil",
  description: "Ce que signifie garder favoris, notes et fichiers dans votre propre navigateur, ce que vous y perdez, et comment Keepall gère les sauvegardes.",
  eyebrow: "Local d’abord",
  readTime: "5 min de lecture",
  contents: [
    { href: "#local", label: "Ce que « local » veut dire ici" },
    { href: "#why", label: "Pourquoi la garder sur votre appareil" },
    { href: "#tradeoffs", label: "Ce que vous y perdez" },
    { href: "#internet", label: "Ce qui utilise encore Internet" },
    { href: "#backup", label: "Garder une sauvegarde" },
    { href: "#start", label: "Commencer une bibliothèque" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Une bibliothèque sans compte</h2>
        <p>La plupart des gestionnaires de favoris stockent vos enregistrements sur leurs serveurs. Vous vous connectez, et le service garde votre bibliothèque pour vous.</p>
        <p>Keepall fonctionne à l’inverse. Vos liens, notes, articles, images, vidéos et documents sont stockés dans votre navigateur, sur votre appareil. Il n’y a pas de compte à créer ni de connexion.</p>
      </section>
      <section id="local">
        <h2>Ce que « local » veut dire ici</h2>
        <p>Keepall stocke la bibliothèque dans IndexedDB, une base de données intégrée au navigateur. Tout ce que vous enregistrez y va, y compris les collections, les étiquettes et les notes personnelles.</p>
        <p>Chaque navigateur, profil et appareil a sa propre bibliothèque. Une bibliothèque dans Chrome sur votre ordinateur portable est séparée de celle de Safari sur votre téléphone. Rien ne se copie automatiquement entre elles.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Bibliothèque Keepall avec des images, des notes et des liens rangés dans des collections et des étiquettes" />
          <figcaption>Tout ce que contient cette bibliothèque, images et fichiers compris, est stocké dans le navigateur.</figcaption>
        </figure>
      </section>
      <section id="why">
        <h2>Pourquoi la garder sur votre appareil</h2>
        <ul>
          <li><strong>Elle fonctionne sans connexion.</strong> Une fois l’app en cache, vous pouvez parcourir, rechercher et modifier votre bibliothèque hors ligne. Articles enregistrés, notes, documents, images et vidéos locales restent lisibles. Voir <Link href={path("/help/offline#available")}>ce qui fonctionne hors ligne</Link>.</li>
          <li><strong>Pas de compte à gérer.</strong> Pas de mot de passe à oublier, pas de service où se connecter. Keepall est gratuit.</li>
          <li><strong>La recherche se fait sur votre appareil.</strong> Keepall recherche dans les titres, les notes, les étiquettes, les articles enregistrés et le contenu des documents, dans le navigateur. Extraire le texte reconnaît le texte en anglais des captures d’écran sans envoyer l’image.</li>
          <li><strong>Votre copie est un fichier que vous gardez.</strong> Une sauvegarde est un seul fichier avec tous vos éléments et médias. Vous décidez où il va.</li>
        </ul>
      </section>
      <section id="tradeoffs">
        <h2>Ce que vous y perdez</h2>
        <p>Une bibliothèque locale a de vrais inconvénients. Mieux vaut les connaître avant d’en construire une.</p>
        <ul>
          <li><strong>Pas de synchronisation.</strong> Votre bibliothèque ne vous suit pas sur un autre appareil. Une sauvegarde déplace une copie une fois, mais les deux bibliothèques évoluent ensuite séparément.</li>
          <li><strong>Le navigateur peut supprimer les données.</strong> Effacer les données du site efface la bibliothèque. Sur un téléphone, le navigateur peut aussi la supprimer quand l’espace manque. Keepall demande au navigateur de protéger son stockage, mais c’est le navigateur qui décide.</li>
          <li><strong>Pas de partage.</strong> Keepall est une bibliothèque personnelle. Il n’y a ni collections partagées ni pages publiques.</li>
          <li><strong>Une seule extension.</strong> Keepall Capture est une extension Chrome pour ordinateur. Sur un téléphone, vous enregistrez dans l’app.</li>
        </ul>
        <p>Si vous avez besoin chaque jour de la même bibliothèque sur plusieurs appareils, un service en ligne avec synchronisation vous conviendra mieux.</p>
      </section>
      <section id="internet">
        <h2>Ce qui utilise encore Internet</h2>
        <p>Un stockage local ne veut pas dire que Keepall ne se connecte jamais. Ouvrir un site d’origine demande une connexion. Les aperçus de liens et Enregistrer pour lire hors ligne envoient l’adresse du lien au serveur de Keepall, qui demande la page publique. Ces requêtes n’incluent ni vos notes, ni vos étiquettes, ni vos collections.</p>
        <p>Sans image d’aperçu enregistrée, l’icône d’un lien peut être chargée depuis le service de favicons de Google, qui reçoit le nom d’hôte du lien. Keepall compte aussi l’usage de l’app avec des événements anonymes qui n’incluent jamais vos titres, liens, notes ou recherches. Vous pouvez les désactiver dans les <Link href="/settings#usage-stats-heading">Paramètres</Link>, sous « Partager des statistiques d’usage anonymes ».</p>
        <p>Le <Link href={path("/help/storage-and-backups#previews")}>guide du stockage</Link> détaille chaque requête, et la <Link href={path("/privacy")}>page de confidentialité</Link> couvre le reste.</p>
      </section>
      <section id="backup">
        <h2>Garder une sauvegarde</h2>
        <p>Comme personne d’autre n’en garde une copie, les sauvegardes sont votre affaire. Keepall propose deux façons de les faire.</p>
        <p>Exporter une sauvegarde télécharge un fichier .keepall.zip avec vos éléments, vos médias et la corbeille. Gardez-le hors du navigateur, par exemple sur un autre disque ou un service de stockage. Les sauvegardes ne sont pas chiffrées : rangez-les là où personne d’autre ne peut les lire.</p>
        <p>Dans un navigateur compatible, les sauvegardes dans un dossier enregistrent une nouvelle copie dans le dossier de votre choix. Tant que Keepall est ouvert, les modifications sont sauvegardées environ toutes les 30 minutes, et les trois dernières copies sont conservées.</p>
        <figure className="kb-figure kb-figure-reader">
          <Image src={backupImage} width={1152} height={1144} sizes="(max-width: 700px) calc(100vw - 64px), 620px" alt="Réglages de sauvegarde avec Export backup, Import backup et Choose backup folder pour les sauvegardes dans un dossier" />
          <figcaption>L’export crée un fichier. Les sauvegardes dans un dossier gardent les trois dernières copies dans un dossier de cet appareil.</figcaption>
        </figure>
        <p>Pour restaurer ou déplacer votre bibliothèque, choisissez « Importer une sauvegarde » dans un autre navigateur, puis « Fusionner » ou « Remplacer la bibliothèque ». Le <Link href={path("/help/storage-and-backups#restore")}>guide de restauration</Link> montre chaque étape.</p>
      </section>
      <section id="start">
        <h2>Commencer une bibliothèque</h2>
        <p>Ouvrez Keepall dans le navigateur où vous voulez garder votre bibliothèque. Pour reprendre ce que vous avez déjà, <Link href={path("/help/import#bookmarks")}>importez les favoris de votre navigateur</Link>.</p>
        <p>Sur ordinateur, ajoutez l’<a href={CHROME_EXTENSION_URL}>extension Chrome</a> pour enregistrer pages, images et passages pendant que vous naviguez. Le <Link href={path("/help/chrome-capture#install")}>guide de l’extension</Link> explique l’installation. Sur un téléphone, <Link href={path("/help/install-keepall#choose")}>ajoutez Keepall à l’écran d’accueil</Link> avant de commencer à enregistrer.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
