import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall ou Eagle : un gestionnaire de ressources sur ordinateur ou une bibliothèque dans votre navigateur",
  description: "Ce qui distingue Keepall et Eagle pour les designers qui collectionnent des références visuelles : formats de fichiers, plugins, outils d’image, plateformes, prix et déplacement de vos ressources.",
  eyebrow: "Comparaison",
  readTime: "6 min de lecture",
  contents: [
    { href: "#local", label: "Tous deux gardent votre bibliothèque sur votre ordinateur" },
    { href: "#eagle", label: "Les points forts d’Eagle" },
    { href: "#keepall", label: "Ce que Keepall fait autrement" },
    { href: "#price", label: "Prix" },
    { href: "#move", label: "Passer d’Eagle à Keepall" },
    { href: "#choose", label: "Lequel choisir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Deux bibliothèques locales, conçues pour des usages différents</h2>
        <p>Eagle est une application de bureau pour les designers. Elle stocke des images, des fichiers de design et d’autres ressources, et vous permet de les étiqueter, de les trier et de les rechercher.</p>
        <p>Keepall est une bibliothèque qui fonctionne dans votre navigateur. Il garde des références, des liens, des notes, des articles enregistrés et des documents, avec des outils d’image pour la couleur et le texte.</p>
        <p>Cette comparaison s’appuie sur le site et les pages d’aide d’Eagle tels qu’ils se présentaient en décembre 2026. Vérifiez leurs pages avant de décider.</p>
      </section>
      <section id="local">
        <h2>Tous deux gardent votre bibliothèque sur votre ordinateur</h2>
        <p>Aucun des deux n’a besoin d’un compte cloud pour garder votre bibliothèque. Eagle la garde dans des dossiers sur votre ordinateur. Pour l’utiliser sur plusieurs ordinateurs, Eagle suggère de placer la bibliothèque dans un dossier tenu à jour par un service de synchronisation cloud.</p>
        <p>Keepall garde la bibliothèque dans le stockage de votre navigateur, sur un seul appareil. Il n’y a pas de synchronisation. Pour la déplacer, vous exportez un fichier de sauvegarde et l’importez ailleurs. Le <Link href={path("/help/storage-and-backups#storage")}>guide du stockage</Link> explique comment cela fonctionne.</p>
      </section>
      <section id="eagle">
        <h2>Les points forts d’Eagle</h2>
        <p>Si votre bibliothèque contient surtout des fichiers de design, Eagle en fait davantage.</p>
        <ul>
          <li><strong>Formats de fichiers.</strong> Eagle dit prévisualiser plus de 100 formats. Keepall enregistre les images PNG, JPEG, GIF, WebP et AVIF, les vidéos MP4 et WebM, les PDF et les fichiers Markdown et texte. Il ne garde pas les fichiers sources de design.</li>
          <li><strong>Plugins.</strong> Eagle a un centre de plugins avec des outils comme un détoureur d’arrière-plan, un convertisseur de formats, un compresseur d’images et un agrandisseur d’images par IA. Keepall n’a pas de plugins.</li>
          <li><strong>Recherche et actions par IA.</strong> Eagle annonce une recherche par IA par description, par couleur ou par images similaires, et des actions par IA qui étiquettent, renomment ou classent de nombreuses ressources selon des règles que vous définissez. Keepall n’étiquette rien automatiquement.</li>
          <li><strong>Enregistrer depuis le navigateur.</strong> L’extension d’Eagle fonctionne dans Chrome, Edge, Safari et Firefox et enregistre dans l’application Eagle. Elle permet l’enregistrement par lots et les captures d’écran. Keepall Capture est une extension Chrome.</li>
          <li><strong>Dossiers verrouillés.</strong> Eagle peut verrouiller des dossiers privés avec un mot de passe. Keepall n’a pas de verrouillage par mot de passe.</li>
        </ul>
        <p>Eagle propose aussi un serveur MCP, pour que des agents IA puissent travailler avec votre bibliothèque. Keepall offre le même type d’accès, décrit plus bas.</p>
      </section>
      <section id="keepall">
        <h2>Ce que Keepall fait autrement</h2>
        <ul>
          <li><strong>Rien à installer.</strong> Keepall fonctionne dans le navigateur. Sur un téléphone, vous pouvez l’ouvrir dans le navigateur ou <Link href={path("/help/install-keepall#choose")}>l’ajouter à l’écran d’accueil</Link>. La page de téléchargement d’Eagle indique Windows et macOS, avec Linux prévu pour Eagle 5. Elle n’indique pas d’application pour téléphone.</li>
          <li><strong>Plus que des images.</strong> Enregistrez des liens avec une note, gardez une copie lisible d’un article pour la lecture hors ligne, et lisez des PDF et des fichiers Markdown à côté de vos images.</li>
          <li><strong>Palettes et texte des captures.</strong> Extraire la palette prélève jusqu’à six couleurs sur votre appareil. Extraire le texte reconnaît le texte en anglais d’une capture d’écran sans l’envoyer. Vous pouvez ensuite rechercher par couleur ou par les mots de l’image.</li>
          <li><strong>Agents IA.</strong> Vous pouvez <Link href={path("/help/ai-agents#connect")}>connecter un agent</Link> comme Claude Code ou Codex pour rechercher dans votre bibliothèque et regarder les images. Par défaut, ses modifications attendent votre validation. Les requêtes passent par le relais de Keepall, chiffrées de bout en bout.</li>
        </ul>
        <figure className="kb-figure kb-figure-reader">
          <Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Cartes Palette et Texte de la capture d’écran de Keepall montrant des échantillons de couleurs extraits et du texte anglais reconnu" />
          <figcaption>Extraire la palette et Extraire le texte enregistrent leurs résultats sous l’image. Les deux fonctionnent sur votre appareil.</figcaption>
        </figure>
      </section>
      <section id="price">
        <h2>Prix</h2>
        <p>Keepall est gratuit et n’a pas d’offre payante.</p>
        <p>Eagle s’achète une seule fois, sans abonnement. Une licence couvre deux ordinateurs, sous macOS ou Windows, et inclut les mises à jour ultérieures. Un essai gratuit de 30 jours donne accès à toutes les fonctions. Consultez la <a href="https://en.eagle.cool/store">boutique Eagle</a> pour le prix actuel.</p>
      </section>
      <section id="move">
        <h2>Passer d’Eagle à Keepall</h2>
        <p>Eagle peut exporter un dossier vers votre ordinateur. Dans Eagle, faites un clic droit sur le dossier, choisissez Export Files, puis Export to Computer. Les sous-dossiers gardent leur structure.</p>
        <ol>
          <li>Exportez un dossier Eagle dans un nouveau dossier vide.</li>
          <li>Dans Keepall, choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer un dossier ».</li>
          <li>Choisissez le dossier exporté, puis « Enregistrer ».</li>
        </ol>
        <p>Keepall place tout le contenu d’un import dans une seule collection qui porte le nom du dossier. Pour garder plusieurs collections, importez chaque dossier Eagle séparément. Keepall ne lit que les fichiers : les étiquettes et les notes ajoutées dans Eagle ne sont pas reprises. Les types de fichiers que Keepall ne prend pas en charge restent dans Eagle. Le <Link href={path("/help/import#images")}>guide d’import</Link> en liste les limites.</p>
      </section>
      <section id="choose">
        <h2>Lequel choisir</h2>
        <p>Choisissez Eagle si vous gérez des fichiers de design et de grandes séries d’images sur un ordinateur, et voulez des plugins et de nombreux formats de fichiers.</p>
        <p>Choisissez Keepall si vous collectionnez des références sur le web, voulez vos liens, notes et articles au même endroit que vos images, et le voulez gratuit dans le navigateur. Ajoutez l’<a href={CHROME_EXTENSION_URL}>extension Chrome</a> pour enregistrer images et pages pendant que vous naviguez.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
