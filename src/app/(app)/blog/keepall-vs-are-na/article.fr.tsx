import Image from "next/image";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall ou Are.na : un réseau partagé de channels ou une bibliothèque privée sur votre appareil",
  description: "Ce qui distingue Keepall et Are.na pour les designers qui collectionnent des références visuelles : communauté, recherche, stockage, prix et déplacement de vos blocks.",
  eyebrow: "Comparaison",
  readTime: "6 min de lecture",
  contents: [
    { href: "#model", label: "Deux idées d’une bibliothèque de références" },
    { href: "#arena", label: "Les points forts d’Are.na" },
    { href: "#keepall", label: "Ce que Keepall fait autrement" },
    { href: "#price", label: "Prix" },
    { href: "#move", label: "Passer d’Are.na à Keepall" },
    { href: "#choose", label: "Lequel choisir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Tous deux collectionnent des références. Un seul est un réseau.</h2>
        <p>Beaucoup de designers gardent leurs références sur Are.na. Images, liens, notes et fichiers vont dans des channels, et d’autres personnes peuvent les voir et les connecter.</p>
        <p>Keepall est une bibliothèque personnelle. Il garde vos références dans votre navigateur, sur un seul appareil, sans compte, et personne d’autre ne les voit.</p>
        <p>Cette comparaison s’appuie sur le site et les pages d’aide d’Are.na tels qu’ils se présentaient en décembre 2026. Vérifiez leurs pages avant de décider.</p>
      </section>
      <section id="model">
        <h2>Deux idées d’une bibliothèque de références</h2>
        <p>Sur Are.na, chaque chose que vous enregistrez est un block, et les blocks vivent dans des channels. Un channel peut être privé, fermé ou ouvert. Les channels privés ne sont visibles que par vous et vos collaborateurs. Les channels fermés sont visibles par tous, mais seuls vous et vos collaborateurs pouvez y ajouter des éléments. Toute personne ayant un compte peut ajouter des éléments à un channel ouvert.</p>
        <p>Quand vous trouvez sur Are.na un block qui convient à l’un de vos channels, vous le connectez. Le même contenu peut alors se trouver dans plusieurs contextes, les vôtres et ceux d’autres personnes. Are.na appelle cela des connections.</p>
        <p>Keepall a des collections et des étiquettes. Un élément appartient à une collection et peut avoir plusieurs étiquettes. Rien n’est partagé, et il n’y a pas d’autres utilisateurs à découvrir.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Collection Design Inspiration de Keepall montrant des références de mise en page, de typographie et des photos d’intérieurs dans une grille" />
          <figcaption>Une collection Keepall de références de design. Elle est stockée dans ce navigateur et vous seul pouvez la voir.</figcaption>
        </figure>
      </section>
      <section id="arena">
        <h2>Les points forts d’Are.na</h2>
        <ul>
          <li><strong>Communauté.</strong> Vous pouvez rechercher dans vos propres channels, dans votre réseau ou dans tout Are.na. Découvrir les channels des autres est une grande part de l’usage qu’en font les designers. Are.na publie aussi une section éditoriale avec des essais et des entretiens.</li>
          <li><strong>Connections.</strong> Vous pouvez connecter à vos propres channels des blocks que d’autres personnes ont enregistrés. Keepall n’a rien de tel.</li>
          <li><strong>Collaboration.</strong> Vous pouvez ajouter des collaborateurs à un channel, et des groupes peuvent posséder des channels. Keepall n’a pas de partage.</li>
          <li><strong>Appareils.</strong> Are.na est un service avec compte : vos channels sont sur chaque appareil où vous vous connectez. Il propose des applications pour iOS et Android et une extension de navigateur. Keepall garde une bibliothèque par navigateur et ne synchronise rien.</li>
          <li><strong>Un portfolio public de vos goûts.</strong> Les channels fermés et ouverts sont visibles par tous. Si vous voulez que d’autres voient ce que vous collectionnez, Are.na le permet. Keepall ne publie rien.</li>
        </ul>
        <p>Are.na dit ne pas avoir de publicité ni de recommandations personnalisées. Ses membres le financent par des offres payantes.</p>
      </section>
      <section id="keepall">
        <h2>Ce que Keepall fait autrement</h2>
        <ul>
          <li><strong>Pas de compte.</strong> Vous ouvrez Keepall et commencez à enregistrer. La bibliothèque reste dans le stockage de votre navigateur, sur cet appareil.</li>
          <li><strong>Des outils d’image sur l’appareil.</strong> Extraire la palette prélève jusqu’à six couleurs d’une image. Vous pouvez copier un code hexadécimal ou rechercher vos images par couleur, par exemple color:#FF5A1F. Extraire le texte reconnaît le texte en anglais d’une capture d’écran sans l’envoyer. Voir le <Link href={path("/help/images-and-videos#palette")}>guide des images</Link>.</li>
          <li><strong>Une recherche dans vos enregistrements.</strong> La recherche couvre les titres, vos notes, les étiquettes, les légendes, les adresses sources, le texte des PDF et des fichiers Markdown, le texte reconnu dans les images et les articles enregistrés pour la lecture hors ligne. Voir le <Link href={path("/help/search#words")}>guide de la recherche</Link>.</li>
          <li><strong>Hors ligne.</strong> Une fois l’app en cache, vous pouvez parcourir, rechercher et lire vos références sans connexion.</li>
          <li><strong>Agents IA.</strong> Vous pouvez <Link href={path("/help/ai-agents#connect")}>connecter un agent</Link> comme Claude Code ou Codex. Il peut rechercher dans vos références, regarder les images et suggérer des étiquettes ou des collections que vous validez. Les requêtes passent par le relais de Keepall, chiffrées de bout en bout. Ce que l’agent lit est envoyé à son fournisseur d’IA.</li>
        </ul>
        <p>Comme la bibliothèque est sur votre appareil, les sauvegardes sont à votre charge. Exporter une sauvegarde, dans Paramètres, télécharge un fichier avec vos éléments et vos images. Le <Link href={path("/help/storage-and-backups#download")}>guide des sauvegardes</Link> explique comment faire.</p>
      </section>
      <section id="price">
        <h2>Prix</h2>
        <p>Keepall est gratuit et n’a pas d’offre payante.</p>
        <p>D’après ses pages d’aide, l’offre gratuite Guest d’Are.na permet jusqu’à 200 connections. Premium coûte 7 $ par mois ou 70 $ par an. Elle ajoute les blocks illimités, un mode lecture pour les blocks de liens, la recherche en texte intégral dans ce texte et une vue en tableau. Plus Plus coûte 150 $ par an et vise un usage intensif. Consultez <a href="https://www.are.na">are.na</a> pour les détails actuels.</p>
      </section>
      <section id="move">
        <h2>Passer d’Are.na à Keepall</h2>
        <p>Les pages d’aide d’Are.na indiquent que vous pouvez télécharger un channel depuis son menu More avec Download channel. Elles ne décrivent pas le contenu du téléchargement : vérifiez les fichiers avant de supprimer quoi que ce soit.</p>
        <ol>
          <li>Téléchargez un channel et placez les fichiers voulus dans un nouveau dossier.</li>
          <li>Dans Keepall, choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer un dossier ».</li>
          <li>Choisissez le dossier. Son nom devient celui de la collection. Choisissez « Enregistrer ».</li>
        </ol>
        <p>Keepall importe les images, les vidéos MP4 et WebM, les PDF et les fichiers Markdown et texte. Les liens doivent être enregistrés de nouveau, par exemple avec l’<a href={CHROME_EXTENSION_URL}>extension Chrome</a>. Le <Link href={path("/help/import#images")}>guide d’import</Link> couvre l’import de dossiers.</p>
      </section>
      <section id="choose">
        <h2>Lequel choisir</h2>
        <p>Choisissez Are.na si vous voulez découvrir des références grâce à d’autres personnes, partager des channels, travailler avec des collaborateurs ou retrouver votre collection sur votre téléphone.</p>
        <p>Choisissez Keepall si vos références sont pour vous seul, si vous les voulez sur votre propre appareil sans compte, et si vous voulez les rechercher par couleur, par vos notes ou par le texte d’une capture d’écran. Vous pouvez aussi utiliser les deux : Are.na pour la recherche publique, Keepall pour le travail privé sur vos projets.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
