import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall ou Milanote : des tableaux pour un projet ou une bibliothèque pour vos références",
  description: "Ce qui distingue Keepall et Milanote pour les designers qui collectionnent des références visuelles : tableaux, collaboration, recherche, usage hors ligne, prix et déplacement de votre travail.",
  eyebrow: "Comparaison",
  readTime: "6 min de lecture",
  contents: [
    { href: "#boards", label: "Des tableaux ou une bibliothèque" },
    { href: "#milanote", label: "Les points forts de Milanote" },
    { href: "#keepall", label: "Ce que Keepall fait autrement" },
    { href: "#price", label: "Prix" },
    { href: "#move", label: "Passer de Milanote à Keepall" },
    { href: "#choose", label: "Lequel choisir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>L’un organise des idées. L’autre garde ce que vous trouvez.</h2>
        <p>Milanote est un outil pour organiser des projets créatifs. Vous placez des notes, des images, des liens, des fichiers et des croquis sur des tableaux, et partagez ces tableaux avec d’autres personnes.</p>
        <p>Keepall est une bibliothèque personnelle de références. Il garde images, liens, notes, articles enregistrés et documents dans votre navigateur, sur un seul appareil, pour que vous puissiez les retrouver plus tard.</p>
        <p>Cette comparaison s’appuie sur le site et les pages d’aide de Milanote tels qu’ils se présentaient en décembre 2026. Vérifiez leurs pages avant de décider.</p>
      </section>
      <section id="boards">
        <h2>Des tableaux ou une bibliothèque</h2>
        <p>Dans Milanote, vous disposez les éléments où vous voulez sur un tableau. Une planche d’inspiration peut montrer images, notes et idées de couleurs côte à côte, dans la mise en page de votre choix. Le tableau lui-même est le travail.</p>
        <p>Keepall n’a pas de tableau libre. Les éléments s’affichent dans une grille ou une liste, regroupés par collections et étiquettes. Vous comparez les références d’une collection, mais vous ne pouvez pas les placer librement.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Vue d’ensemble des collections de Keepall avec les aperçus des dossiers Design Inspiration, Quiet spaces et Weekend projects" />
          <figcaption>Keepall regroupe les références dans des collections. Il les affiche dans une grille ou une liste, pas sur un tableau.</figcaption>
        </figure>
      </section>
      <section id="milanote">
        <h2>Les points forts de Milanote</h2>
        <ul>
          <li><strong>Mise en page visuelle.</strong> Les tableaux vous permettent de créer une planche d’inspiration ou de mettre en page tout un projet. Keepall ne peut pas le faire.</li>
          <li><strong>Collaboration.</strong> Vous pouvez inviter des personnes à modifier, commenter ou consulter un tableau. L’offre gratuite permet un nombre illimité de tableaux partagés. Keepall n’a pas de partage.</li>
          <li><strong>Appareils.</strong> Milanote est un service avec compte, avec des applications mobiles, une application de bureau et un web clipper. Vos tableaux sont sur chaque appareil où vous vous connectez. Keepall garde une bibliothèque par navigateur et ne synchronise rien.</li>
          <li><strong>Export pour présenter.</strong> Un tableau s’exporte en PDF, en PNG, en document Word, en Markdown ou en texte brut. Vous pouvez aussi télécharger ses images et fichiers dans un ZIP.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>Ce que Keepall fait autrement</h2>
        <ul>
          <li><strong>Pas de compte, pas de limite d’éléments.</strong> Keepall n’a pas de limites d’offre. Votre navigateur décide de l’espace que la bibliothèque peut utiliser, et Paramètres en affiche l’estimation.</li>
          <li><strong>Une recherche dans vos enregistrements.</strong> La recherche couvre les titres, vos notes, les étiquettes, le texte des PDF et des fichiers Markdown, le texte reconnu dans les images et les articles enregistrés pour la lecture hors ligne. Voir le <Link href={path("/help/search#words")}>guide de la recherche</Link>.</li>
          <li><strong>Des outils d’image sur l’appareil.</strong> Extraire la palette prélève jusqu’à six couleurs d’une image, et vous pouvez ensuite rechercher par couleur, par exemple color:blue. Extraire le texte reconnaît le texte en anglais d’une capture d’écran sans l’envoyer.</li>
          <li><strong>Hors ligne.</strong> Une fois l’app en cache, vous pouvez parcourir, rechercher et lire vos enregistrements sans connexion. La page d’aide de Milanote indique que ses applications pour téléphone ont besoin d’une connexion Internet pour afficher et modifier les tableaux.</li>
          <li><strong>Agents IA.</strong> Vous pouvez <Link href={path("/help/ai-agents#connect")}>connecter un agent</Link> comme Claude Code ou Codex pour rechercher dans vos références et suggérer des étiquettes ou des collections. Par défaut, ses modifications attendent votre validation. Les requêtes passent par le relais de Keepall, chiffrées de bout en bout.</li>
        </ul>
        <p>Comme la bibliothèque est sur votre appareil, les sauvegardes sont à votre charge. Exporter une sauvegarde, dans Paramètres, télécharge un fichier avec vos éléments et vos images. Voir le <Link href={path("/help/storage-and-backups#download")}>guide des sauvegardes</Link>.</p>
      </section>
      <section id="price">
        <h2>Prix</h2>
        <p>Keepall est gratuit et n’a pas d’offre payante.</p>
        <p>L’offre gratuite de Milanote comprend 100 notes, images ou liens, 10 envois de fichiers et un nombre illimité de tableaux partagés. L’offre payante coûte 9,99 $ par personne et par mois en facturation annuelle, ou 12,50 $ en facturation mensuelle, sans limite de notes ni d’envois. Une offre équipe est indiquée à 49 $ par mois en facturation annuelle. Consultez la <a href="https://milanote.com/plans">page des offres</a> pour les détails actuels.</p>
      </section>
      <section id="move">
        <h2>Passer de Milanote à Keepall</h2>
        <p>L’<a href="https://help.milanote.com/en/articles/111395-exporting-your-work">export de Milanote</a> se lance depuis le menu Export, en haut à droite d’un tableau. Votre tableau Home ne peut pas être exporté.</p>
        <ol>
          <li>Ouvrez un tableau et choisissez Generate ZIP dans le menu Export. Milanote vous envoie un e-mail quand le fichier est prêt.</li>
          <li>Décompressez le fichier dans un nouveau dossier vide.</li>
          <li>Dans Keepall, choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer un dossier ».</li>
          <li>Choisissez le dossier, puis « Enregistrer ». Son nom devient celui de la collection.</li>
        </ol>
        <p>Pour le texte d’un tableau, exportez-le en Markdown. Keepall importe le fichier .md comme un document Markdown que vous pouvez lire et rechercher. Les liens qu’il contient ne deviennent pas des éléments de lien séparés : enregistrez de nouveau ceux dont vous avez besoin, par exemple avec l’<a href={CHROME_EXTENSION_URL}>extension Chrome</a>. Le <Link href={path("/help/import#images")}>guide d’import</Link> couvre l’import de dossiers.</p>
      </section>
      <section id="choose">
        <h2>Lequel choisir</h2>
        <p>Choisissez Milanote si vous devez mettre en page un projet visuellement, partager des tableaux avec des clients ou y travailler en équipe.</p>
        <p>Choisissez Keepall si vous voulez un endroit privé pour garder chaque référence que vous trouvez, la retrouver plus tard par vos notes, par couleur ou par le texte d’une image, et l’utiliser gratuitement sans compte. Vous pouvez aussi utiliser les deux : Keepall pour collectionner, Milanote pour mettre en page un projet.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
