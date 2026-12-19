import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall ou Raindrop.io : une bibliothèque sur votre appareil ou des favoris dans le cloud",
  description: "Ce qui distingue Keepall et Raindrop.io pour le stockage, la synchronisation, la recherche et le prix, et lequel convient à votre façon d’enregistrer.",
  eyebrow: "Comparaison",
  readTime: "6 min de lecture",
  contents: [
    { href: "#storage", label: "Où vivent vos enregistrements" },
    { href: "#raindrop", label: "Les points forts de Raindrop.io" },
    { href: "#keepall", label: "Ce que Keepall fait autrement" },
    { href: "#price", label: "Prix" },
    { href: "#move", label: "Importer vos favoris Raindrop.io dans Keepall" },
    { href: "#choose", label: "Lequel choisir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Deux réponses à la même question</h2>
        <p>Raindrop.io et Keepall gardent tous deux des liens, des fichiers et des notes que vous voulez retrouver. Leur plus grande différence tient à l’endroit où vit la bibliothèque.</p>
        <p>Raindrop.io est un service en ligne avec un compte. Keepall garde votre bibliothèque dans votre navigateur, sur un seul appareil, sans compte. La plupart des autres différences découlent de ce choix.</p>
        <p>Cette comparaison s’appuie sur le site et les pages d’aide de Raindrop.io tels qu’ils se présentaient en décembre 2026. Les offres et les fonctions peuvent changer : vérifiez leurs pages avant de décider.</p>
      </section>
      <section id="storage">
        <h2>Où vivent vos enregistrements</h2>
        <p>Raindrop.io se décrit comme entièrement basé sur le cloud. Vous vous connectez, et vos favoris sont disponibles sur chaque appareil où vous l’utilisez.</p>
        <p>Keepall stocke la bibliothèque dans une base de données de votre navigateur. Liens, notes, articles enregistrés, images, vidéos et documents restent dans ce profil de navigateur, sur cet appareil. Chaque navigateur, profil et appareil a sa propre bibliothèque, et il n’y a pas de synchronisation automatique.</p>
        <p>Pour déplacer une bibliothèque Keepall, vous exportez une sauvegarde et l’importez ailleurs. Cela copie la bibliothèque une fois, sans garder les deux synchronisées. Le <Link href={path("/help/storage-and-backups#storage")}>guide du stockage</Link> l’explique en détail.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Bibliothèque Keepall montrant des images, des notes Markdown et texte, un lien enregistré, des collections et des étiquettes dans une même grille" />
          <figcaption>Une bibliothèque Keepall réunit liens, notes, images et documents. Tout est stocké dans ce navigateur.</figcaption>
        </figure>
      </section>
      <section id="raindrop">
        <h2>Les points forts de Raindrop.io</h2>
        <p>Si vous avez besoin des mêmes favoris sur votre téléphone et votre ordinateur, Raindrop.io s’en charge. Keepall, non.</p>
        <ul>
          <li><strong>Synchronisation et applications.</strong> Raindrop.io propose des applications pour Windows, Mac, iPhone, iPad et Android, et des extensions pour Chrome, Firefox, Safari et Edge. Keepall Capture est une extension Chrome pour ordinateur. Sur un téléphone, vous ouvrez Keepall dans le navigateur ou l’ajoutez à l’écran d’accueil.</li>
          <li><strong>Partage et collaboration.</strong> Raindrop.io permet d’inviter des membres dans une collection, gratuitement avec les offres Free et Pro. Vous pouvez choisir qui accède à une collection et la publier sous forme de page publique. Keepall n’a pas de partage : c’est une bibliothèque personnelle.</li>
          <li><strong>Surlignages et rappels.</strong> Raindrop.io offre les surlignages dans son offre gratuite, et les rappels et annotations dans Pro. Keepall a une note personnelle par élément, mais ni surlignage ni rappel.</li>
          <li><strong>Intégrations.</strong> Raindrop.io propose une API et de nombreuses intégrations avec d’autres services. Keepall n’en a pas. Il peut se connecter à un agent IA sur votre ordinateur.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>Ce que Keepall fait autrement</h2>
        <p>Keepall est conçu pour une personne qui veut garder sa bibliothèque sur son propre appareil.</p>
        <ul>
          <li><strong>Pas de compte.</strong> Ouvrez l’app et commencez à enregistrer. Pas d’inscription, pas de mot de passe.</li>
          <li><strong>Une recherche dans le contenu.</strong> La recherche couvre les titres, les notes, les étiquettes, le texte des articles enregistrés, le contenu des documents et le texte reconnu dans les images. Voir le <Link href={path("/help/search#words")}>guide de la recherche</Link>.</li>
          <li><strong>Des outils d’image sur l’appareil.</strong> Extraire le texte reconnaît le texte en anglais d’une capture d’écran sans l’envoyer. Extraire la palette permet de rechercher des images par couleur. Le <Link href={path("/help/images-and-videos#image-text")}>guide des images</Link> couvre les deux.</li>
          <li><strong>Lecture hors ligne.</strong> Enregistrer pour lire hors ligne garde une copie lisible d’un article. Une fois l’app en cache, vous pouvez parcourir, rechercher et lire vos enregistrements sans connexion. Voir <Link href={path("/help/offline#available")}>ce qui fonctionne hors ligne</Link>.</li>
          <li><strong>Des sauvegardes que vous gardez.</strong> Exporter une sauvegarde télécharge un fichier avec vos éléments et vos médias. Dans un navigateur compatible, les sauvegardes dans un dossier enregistrent une copie dans le dossier de votre choix environ toutes les 30 minutes tant que Keepall est ouvert.</li>
        </ul>
        <p>Certaines fonctions utilisent tout de même Internet. Les aperçus de liens et la capture d’articles envoient l’adresse du lien au serveur de Keepall, qui récupère la page publique. Vos notes, étiquettes et collections ne sont pas envoyées.</p>
      </section>
      <section id="price">
        <h2>Prix</h2>
        <p>Keepall est gratuit et n’a pas d’offre payante.</p>
        <p>Raindrop.io propose une offre gratuite avec favoris, collections et appareils illimités, et 100 Mo d’envois par mois. Pro ajoute la recherche en texte intégral, des copies permanentes des pages, des sauvegardes quotidiennes, un assistant IA et 10 Go d’envois par mois. Pro se paie au mois ou à l’année. Consultez leur <a href="https://raindrop.io/pro/buy">page des offres</a> pour le prix actuel.</p>
      </section>
      <section id="move">
        <h2>Importer vos favoris Raindrop.io dans Keepall</h2>
        <p>Raindrop.io exporte les favoris dans un fichier HTML au même format que les navigateurs. Keepall importe ce format avec Importer les favoris du navigateur. Les dossiers du fichier deviennent des collections.</p>
        <ol>
          <li>Dans l’app web ou de bureau de Raindrop.io, exportez une collection ou tout votre compte en HTML. Leur <a href="https://help.raindrop.io/export">guide d’export</a> montre les étapes et précise que l’app Android ne peut pas encore exporter.</li>
          <li>Dans Keepall, choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer les favoris du navigateur ».</li>
          <li>Choisissez le fichier HTML, puis « Importer des favoris ».</li>
          <li>Lisez les totaux ajoutés, fusionnés et ignorés, puis ouvrez une collection familière pour la vérifier.</li>
        </ol>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Boîte de dialogue d’import des favoris du navigateur avec les choix qui règlent comment les dossiers mettent à jour les collections Keepall" />
          <figcaption>Le même import lit les exports des navigateurs et d’autres fichiers de favoris HTML.</figcaption>
        </figure>
        <p>L’import reprend les adresses, les titres et les dossiers. Gardez votre export Raindrop.io jusqu’à ce que vous ayez vérifié le résultat. Le <Link href={path("/help/import#bookmarks")}>guide d’import</Link> explique chaque option de dossier.</p>
      </section>
      <section id="choose">
        <h2>Lequel choisir</h2>
        <p>Choisissez Raindrop.io si vous avez besoin de vos favoris sur plusieurs appareils, voulez des applications mobiles natives ou partagez des collections avec d’autres personnes.</p>
        <p>Choisissez Keepall si vous travaillez surtout sur un ordinateur, ne voulez pas de compte et voulez que votre bibliothèque soit stockée sur votre appareil. Ajoutez l’<a href={CHROME_EXTENSION_URL}>extension Chrome</a> pour enregistrer pages, images et passages pendant que vous naviguez, et exportez une sauvegarde après des ajouts importants.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
