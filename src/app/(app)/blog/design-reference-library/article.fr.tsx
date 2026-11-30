import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import saveItemImage from "../../../../../public/marketing/app-save-item.webp";
import tagsImage from "../../../../../public/marketing/app-tags.webp";
import searchImage from "../../../../../public/marketing/app-design-search.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Créer une bibliothèque de références de design pour votre prochain projet",
  description: "Enregistrez des références de design avec leur source et une note utile, puis retrouvez des exemples pour les décisions de votre prochain projet.",
  eyebrow: "Références de design",
  readTime: "4 min de lecture",
  contents: [
    { href: "#collection", label: "Donner une collection au projet" },
    { href: "#context", label: "Enregistrer la source et la raison" },
    { href: "#tags", label: "Utiliser des étiquettes pour les détails récurrents" },
    { href: "#return", label: "Revenir avec une question" },
    { href: "#backup", label: "Garder une copie du travail" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Partez de la décision à prendre</h2>
        <p>Une référence doit vous aider à prendre une décision. Enregistrez une page pour sa typographie lisible, une capture d’écran pour sa navigation ou une photo pour les couleurs que vous voulez essayer. Notez le détail qui compte.</p>
        <p>Avant de commencer, enregistrez une note qui décrit le projet, par exemple « Un portfolio avec des études de cas lisibles et bien aérées ». Servez-vous de ce brief pour décider quelles références ont leur place.</p>
      </section>
      <section id="collection">
        <h2>Donner une collection au projet</h2>
        <p>Dans « Enregistrer un élément », saisissez « Refonte du portfolio » sous « Collection », choisissez « Créer une collection », puis enregistrez la référence. Choisissez cette collection pour vos prochains enregistrements ou déplacez-y des éléments existants. Choisissez « Toutes les collections » dans la barre latérale pour parcourir les aperçus des dossiers.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Vue d’ensemble des collections de Keepall avec les aperçus des dossiers Design Inspiration, Quiet spaces et Weekend projects" />
          <figcaption>« Toutes les collections » ouvre la vue d’ensemble des dossiers. Choisissez un dossier pour voir ses éléments enregistrés.</figcaption>
        </figure>
        <p>Pour des recherches générales, une collection plus large peut convenir. L’exemple ci-dessous regroupe mises en page, typographie et photos sous « Design Inspiration ». Utilisez une collection de projet lorsque vous devez examiner un ensemble précis.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="La collection Design Inspiration de Keepall affichant en grille des références de mise en page, de typographie et des photos d’intérieurs" />
          <figcaption>La collection Design Inspiration est sélectionnée dans Keepall. La grille affiche les références enregistrées dans cette collection.</figcaption>
        </figure>
        <p>Laissez les références dans « Non classés » jusqu’à ce que vous sachiez où les ranger. Découvrez <Link href={path("/help/collections-and-tags#collections")}>le fonctionnement des collections</Link>.</p>
      </section>
      <section id="context">
        <h2>Enregistrer la source et la raison</h2>
        <p>Enregistrez un lien pour revenir sur un site web, ou une image pour une composition ou un détail précis. Choisissez « Enregistrer un élément » pour coller un lien ou une image, ou « Ajouter des fichiers » pour des fichiers image. Ajoutez un lien source pour pouvoir revenir à l’original.</p>
        <figure className="kb-figure kb-figure-drawer">
          <Image src={saveItemImage} width={960} height={2200} sizes="(max-width: 480px) calc(100vw - 64px), 400px" alt="Panneau Enregistrer dans Keepall avec un lien sur les grilles CSS, une note personnelle, la collection Design Inspiration et l’étiquette favorites" />
          <figcaption>Enregistrez un lien avec une note personnelle, une collection et une étiquette.</figcaption>
        </figure>
        <p>Ajoutez une note qui décrit ce que vous avez remarqué. Donnez à l’élément un titre que vous pourriez rechercher. Pour le modifier plus tard, ouvrez le menu de l’élément, choisissez « Modifier », puis enregistrez vos modifications.</p>
        <blockquote className="kb-example">
          <p>« La colonne de texte étroite rend la longue étude de cas facile à lire. Essayer cet espacement pour les pages projet du portfolio. »</p>
        </blockquote>
        <p>Une note courte comme « espacement généreux pour l’étude de cas » peut suffire. Le <Link href={path("/help/getting-started#first-save")}>guide du premier enregistrement</Link> couvre les liens, et le <Link href={path("/help/images-and-videos#images")}>guide des images</Link> explique comment enregistrer des images avec leur source.</p>
      </section>
      <section id="tags">
        <h2>Utiliser des étiquettes pour les détails récurrents</h2>
        <p>Utilisez une collection pour le projet, et des étiquettes pour les détails communs à plusieurs projets, comme « typographie » ou « navigation ». Une référence peut avoir plusieurs étiquettes.</p>
        <p>Choisissez des étiquettes que vous comptez parcourir. Si chaque référence porte l’étiquette « inspiration », une étiquette plus précise vous aidera sans doute à trouver le détail recherché.</p>
        <p>Dans le menu à trois points d’un élément, choisissez « Étiquettes » pour ajouter ou retirer une étiquette. Vous pouvez aussi choisir des étiquettes dans « Enregistrer un élément » avant d’enregistrer. Sélectionnez une étiquette dans la barre latérale pour retrouver ces références.</p>
        <figure className="kb-figure">
          <Image src={tagsImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="L’étiquette favorites sélectionnée dans Keepall, avec une référence de design correspondante" />
          <figcaption>L’étiquette favorites limite la bibliothèque à une seule référence marquée.</figcaption>
        </figure>
        <p>Le <Link href={path("/help/collections-and-tags#tags")}>guide des étiquettes</Link> montre comment les ajouter et filtrer votre bibliothèque.</p>
      </section>
      <section id="return">
        <h2>Revenir avec une question</h2>
        <p>Ouvrez la collection du projet avec une question en tête, par exemple la mise en page de la première étude de cas. Utilisez « Vue en grille » pour comparer les images ou « Vue en liste » pour lire les titres et les notes.</p>
        <p>Recherchez des mots dont vous vous souvenez dans vos notes. Ci-dessous, « quiet spaces » trouve des notes d’images et une note indépendante dans différentes collections.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Une recherche de quiet spaces dans Keepall affichant quatre résultats, avec les mots correspondants surlignés dans des notes d’images et une note indépendante" />
          <figcaption>La recherche quiet spaces trouve des notes dans différentes collections. Les mots surlignés montrent pourquoi chaque résultat correspond.</figcaption>
        </figure>
        <p>Choisissez un détail à essayer et notez pourquoi il correspond à votre brief. Testez-le dans votre projet avant de collecter d’autres exemples.</p>
        <p>Utilisez le filtre par type à côté de la recherche pour affiner le résultat, ou choisissez une collection ou une étiquette dans la barre latérale. Pendant une recherche, ouvrez le menu de tri et choisissez « Pertinence » pour afficher d’abord les correspondances dans les titres. Pour en savoir plus, consultez <Link href={path("/help/search#words")}>le guide de la recherche et des filtres</Link>.</p>
      </section>
      <section id="backup">
        <h2>Garder une copie du travail</h2>
        <p>Vos références et vos notes se trouvent dans ce profil de navigateur, sur cet appareil. Après une séance de recherche utile, ouvrez Paramètres, choisissez « Stockage et sauvegardes », puis « Exporter une sauvegarde ». Conservez le fichier téléchargé en dehors de l’app. Il contient les données de votre bibliothèque et les fichiers image enregistrés.</p>
        <p>Suivez le <Link href={path("/help/storage-and-backups#download")}>guide de sauvegarde</Link> avant d’effacer les données du navigateur ou de passer à un autre navigateur.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
