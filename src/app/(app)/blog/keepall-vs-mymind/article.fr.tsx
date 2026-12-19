import Image from "next/image";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall ou mymind : organiser votre bibliothèque vous-même ou la laisser trier par l’IA",
  description: "Ce qui distingue Keepall et mymind pour l’organisation, la recherche, le stockage, les plateformes et le prix, et à qui chacun convient.",
  eyebrow: "Comparaison",
  readTime: "6 min de lecture",
  contents: [
    { href: "#organize", label: "Trié par l’IA ou par vous" },
    { href: "#search", label: "Recherche et images" },
    { href: "#storage", label: "Où vivent vos enregistrements" },
    { href: "#price", label: "Prix" },
    { href: "#move", label: "Passer de mymind à Keepall" },
    { href: "#choose", label: "Lequel choisir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Deux espaces privés, de deux façons</h2>
        <p>mymind et Keepall sont des espaces personnels pour vos liens, notes, images et articles. Aucun des deux n’a de fonctions sociales.</p>
        <p>Ils diffèrent sur deux points. Avec les offres IA de mymind, l’IA trie et étiquette vos enregistrements, et mymind les synchronise entre vos appareils. Keepall vous laisse organiser et garde la bibliothèque sur un seul appareil.</p>
        <p>Cette comparaison s’appuie sur le site et les pages d’aide de mymind tels qu’ils se présentaient en décembre 2026. Vérifiez leurs pages avant de décider.</p>
      </section>
      <section id="organize">
        <h2>Trié par l’IA ou par vous</h2>
        <p>mymind affirme que « les dossiers sont morts ». Avec les offres Student of Life et Mastermind, l’IA étiquette et classe ce que vous enregistrez, avec l’étiquetage d’images par IA et les Smart Spaces, qui regroupent les enregistrements proches. Seule l’offre Mastermind ajoute des résumés par IA des articles et des PDF. L’offre The Bookmarker n’a aucune fonction d’IA.</p>
        <p>Keepall n’étiquette rien automatiquement. Vous rangez vos enregistrements dans des collections et ajoutez vous-même les étiquettes ; les nouveaux enregistrements attendent dans « Non classés » jusqu’à ce que vous décidiez. Cela demande plus d’effort. En échange, la structure est celle que vous avez choisie, et elle reste prévisible.</p>
        <p>Si vous voulez de l’aide, vous pouvez <Link href={path("/help/ai-agents#connect")}>connecter un agent IA</Link> comme Claude Code ou Codex. Il peut rechercher dans votre bibliothèque et suggérer des étiquettes ou des collections. Par défaut, ses modifications attendent votre validation. Ce que l’agent lit est envoyé à son fournisseur d’IA.</p>
      </section>
      <section id="search">
        <h2>Recherche et images</h2>
        <p>mymind décrit une recherche par mot-clé, couleur, marque ou date. Les offres Student of Life et Mastermind comprennent la reconnaissance du texte dans les images.</p>
        <p>Keepall recherche dans les titres, les notes, les étiquettes, les articles enregistrés, le contenu des documents et le texte reconnu dans les images. Extraire le texte reconnaît le texte en anglais d’une capture d’écran sur votre appareil, sans envoyer l’image. Après Extraire la palette, vous pouvez rechercher des images par couleur, par exemple color:red. Voir le <Link href={path("/help/search#colors")}>guide de la recherche</Link>.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Recherche Keepall de field notes qui trouve un titre, un fichier Markdown, du texte reconnu dans une image et le contenu d’un PDF" />
          <figcaption>Une seule recherche trouve les mots dans les titres, le contenu des fichiers et le texte lu dans une image.</figcaption>
        </figure>
        <p>Dans Keepall, la reconnaissance du texte et l’analyse des couleurs ne démarrent que lorsque vous les choisissez pour une image. Elles ne sont pas automatiques.</p>
      </section>
      <section id="storage">
        <h2>Où vivent vos enregistrements</h2>
        <p>mymind est un service avec compte qui se synchronise entre vos appareils. Il propose des applications pour iPhone, Android et macOS, et des extensions pour Chrome, Brave, Edge et Safari. Son manifeste promet l’absence de publicité et de collaboration.</p>
        <p>Keepall stocke la bibliothèque dans votre navigateur, sur un seul appareil, sans compte. Chaque navigateur et chaque appareil a sa propre bibliothèque, et il n’y a pas de synchronisation automatique. L’<a href={CHROME_EXTENSION_URL}>extension Chrome</a> fonctionne sur ordinateur. Sur un téléphone, vous ouvrez Keepall dans le navigateur ou <Link href={path("/help/install-keepall#choose")}>l’ajoutez à l’écran d’accueil</Link>.</p>
        <p>Comme la bibliothèque est sur votre appareil, les sauvegardes sont à votre charge. Exporter une sauvegarde, dans Paramètres, télécharge un fichier avec vos éléments et vos médias. Le <Link href={path("/help/storage-and-backups#download")}>guide des sauvegardes</Link> explique comment en garder une copie ailleurs.</p>
      </section>
      <section id="price">
        <h2>Prix</h2>
        <p>Keepall est gratuit.</p>
        <p>mymind affiche quatre offres sur sa page de tarifs. The Bookmarker coûte 4,99 $ par mois, sans fonctions d’IA. Student of Life coûte 7,99 $ par mois ou 79 $ par an. Mastermind coûte 12,99 $ par mois ou 129 $ par an. Les trois premières n’ont pas de limite de cartes. Une quatrième offre, Newton, est indiquée comme pas encore disponible. Consultez la <a href="https://mymind.com/pricing">page des tarifs</a> pour les détails actuels.</p>
      </section>
      <section id="move">
        <h2>Passer de mymind à Keepall</h2>
        <p>L’<a href="https://mymind.helpscoutdocs.com/article/18-can-i-export">export de mymind</a> se lance depuis votre page Compte, dans Chrome ou Edge sur ordinateur. Il enregistre vos images et vos PDF comme fichiers dans le dossier de votre choix. Vos notes, citations, liens et surlignages vont dans un seul fichier, cards.csv.</p>
        <ol>
          <li>Exportez votre mind dans un nouveau dossier vide.</li>
          <li>Dans Keepall, choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer un dossier ».</li>
          <li>Choisissez le dossier d’export, puis « Enregistrer ».</li>
        </ol>
        <p>Keepall importe les images et les PDF. Il ne peut pas importer cards.csv : les liens et les notes de ce fichier doivent être enregistrés de nouveau. Le <Link href={path("/help/import#images")}>guide d’import</Link> couvre l’import de dossiers.</p>
      </section>
      <section id="choose">
        <h2>Lequel choisir</h2>
        <p>Choisissez mymind si vous voulez qu’une offre IA trie et étiquette vos enregistrements, si vous utilisez un iPhone ou un téléphone Android autant qu’un ordinateur, ou si vous voulez les résumés par IA de Mastermind.</p>
        <p>Choisissez Keepall si vous préférez organiser votre propre bibliothèque, travaillez surtout sur un ordinateur, et la voulez gratuite et sur votre appareil.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
