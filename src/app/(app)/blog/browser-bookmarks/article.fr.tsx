import Image from "next/image";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import bookmarkResultImage from "../../../../../public/help/bookmark-result.webp";
import bookmarksImage from "../../../../../public/marketing/app-bookmarks.webp";
import bookmarkNoteImage from "../../../../../public/marketing/app-bookmark-note.webp";
import bookmarkSearchImage from "../../../../../public/marketing/app-bookmark-search.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Importer les favoris du navigateur et les retrouver",
  description: "Importez les favoris de votre navigateur dans Keepall et retrouvez-les plus facilement grâce aux collections, aux notes personnelles et à la recherche.",
  eyebrow: "Favoris du navigateur",
  readTime: "5 min de lecture",
  contents: [
    { href: "#import", label: "Exporter et importer vos favoris" },
    { href: "#check", label: "Vérifier un dossier familier" },
    { href: "#organize", label: "Organiser un groupe utile" },
    { href: "#find", label: "Ajouter des notes faciles à retrouver" },
    { href: "#backup", label: "Sauvegarder la bibliothèque" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Partez de ce que vous avez déjà enregistré</h2>
        <p>D’anciens favoris peuvent encore servir pour un projet, un cours ou un voyage. Commencez par un dossier que vous voulez réutiliser.</p>
        <p>Importez-les dans Keepall pour y ajouter des notes personnelles et les parcourir avec vos fichiers et images enregistrés. L’export laisse les favoris de votre navigateur en place.</p>
      </section>
      <section id="import">
        <h2>Exporter et importer vos favoris</h2>
        <p>Dans le gestionnaire de favoris de votre navigateur, exportez vos favoris dans un fichier HTML. Conservez cet export d’origine jusqu’à ce que vous ayez vérifié l’importation. Si Keepall contient déjà des éléments importants, <Link href={path("/help/storage-and-backups#download")}>téléchargez une sauvegarde</Link> avant d’ajouter un lot volumineux.</p>
        <ol>
          <li>Ouvrez Keepall dans le profil de navigateur où vous voulez conserver cette bibliothèque.</li>
          <li>Choisissez « Enregistrer un élément », puis « Importation groupée » et « Importer les favoris du navigateur ».</li>
          <li>Sélectionnez l’export HTML de votre navigateur.</li>
          <li>Choisissez comment les dossiers du navigateur mettent à jour les collections lorsqu’un lien existe déjà, puis choisissez « Importer des favoris ».</li>
          <li>Consultez dans « Importation groupée » le nombre de favoris ajoutés, fusionnés et ignorés, puis choisissez « Terminé ».</li>
        </ol>
        <p>Le <Link href={path("/help/import#bookmarks")}>guide d’importation des favoris</Link> détaille ces étapes. Un export de favoris du navigateur et une sauvegarde Keepall sont des fichiers différents. Pour l’export HTML, utilisez l’option d’importation des favoris.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Boîte de dialogue Importer les favoris du navigateur proposant les choix Dossier du navigateur → « Non classés » uniquement, Garder les collections Keepall et Les dossiers du navigateur l’emportent" />
          <figcaption>L’option par défaut déplace les liens de « Non classés » vers la collection de leur dossier du navigateur. Les liens déjà classés gardent leur collection Keepall.</figcaption>
        </figure>
        <p>Les étiquettes du navigateur sont ajoutées quelle que soit l’option. Les nouveaux liens prennent leur dossier du navigateur comme collection. Le choix ci-dessus concerne les liens existants.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkResultImage} width={960} height={848} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Importation groupée affichant Favoris — ajoutés : 5, fusionnés : 0, ignorés : 0 après l’importation de l’export HTML d’exemple" />
          <figcaption>Cet export d’exemple a ajouté cinq liens. Consultez votre propre résultat avant de fermer la boîte de dialogue.</figcaption>
        </figure>
        <p>Cette importation est ponctuelle. Les modifications faites ensuite dans le gestionnaire de favoris de votre navigateur ne mettent pas automatiquement à jour votre bibliothèque Keepall.</p>
      </section>
      <section id="check">
        <h2>Vérifier un dossier familier</h2>
        <p>Choisissez un dossier que vous connaissez bien et ouvrez sa collection. Vérifiez quelques titres, puis utilisez l’adresse source pour confirmer que le lien mène bien où vous l’attendez. Gardez le fichier d’origine le temps d’examiner tout ce qui semble anormal.</p>
        <p>Choisissez « Tous les éléments » pour parcourir toute la bibliothèque, ou une collection pour n’en voir qu’un groupe. Ci-dessous, le dossier importé Weeknight recipes contient trois liens avec leurs titres et adresses sources exportés.</p>
        <figure className="kb-figure">
          <Image src={bookmarksImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Collection Weeknight recipes affichant les trois liens de recettes importés depuis l’export de favoris d’exemple" />
          <figcaption>Un dossier du navigateur devient une collection Keepall. Ces liens importés s’affichent sans aperçu du site.</figcaption>
        </figure>
        <p>Importer un favori enregistre son adresse. Le site d’origine peut changer ou disparaître. Notez les informations importantes dans une note personnelle, ou <Link href={path("/help/saved-articles#capture")}>enregistrez une copie lisible de l’article</Link> lorsque c’est possible.</p>
      </section>
      <section id="organize">
        <h2>Organiser un groupe utile</h2>
        <p>Choisissez une collection dont vous avez besoin maintenant. Renommez les titres vagues, déplacez les éléments mal rangés et ajoutez des notes aux liens utiles.</p>
        <p>Utilisez une collection pour un groupe que vous voulez ouvrir ensemble, et une étiquette pour une idée qui traverse ces groupes. Par exemple, une étiquette « soir de semaine » peut relier des recettes de plusieurs collections. Ajoutez-la seulement là où elle vous aide à choisir quoi cuisiner.</p>
        <p>Les éléments sans collection apparaissent dans « Non classés ». Laissez-les-y jusqu’à ce que vous sachiez où les ranger.</p>
        <p>Pour les commandes, découvrez comment <Link href={path("/help/collections-and-tags#collections")}>déplacer des éléments dans des collections</Link> et <Link href={path("/help/collections-and-tags#tags")}>ajouter des étiquettes</Link>.</p>
      </section>
      <section id="find">
        <h2>Ajouter des notes faciles à retrouver</h2>
        <p>Ajoutez une note personnelle contenant les mots que vous chercheriez. Pour une recette, essayez « dîner rapide aux lentilles, ingrédients du placard ». Pour un tutoriel, décrivez le problème qu’il vous a aidé à résoudre.</p>
        <p>Essayez de rechercher ces mots avant de réorganiser d’autres éléments. Keepall recherche dans les titres, les étiquettes, les notes et les adresses sources. Vous pouvez affiner les résultats par collection, par étiquette ou par type d’élément. S’il manque un élément attendu, effacez ces filtres et réessayez.</p>
        <p>Ouvrez le menu à trois points d’un élément et choisissez « Modifier » pour ajouter votre note, puis choisissez « Enregistrer les modifications ». Dans cet exemple, le lien importé vers la soupe de lentilles porte la note « Quick pantry dinner ». La recherche « pantry dinner » le trouve, même si ces mots ne figurent pas dans son titre.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkNoteImage} width={1344} height={1408} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Boîte de dialogue Modifier les détails du lien avec le titre importé de la soupe de lentilles et une note commençant par Quick pantry dinner" />
          <figcaption>« Modifier » garde votre note personnelle séparée du titre du favori. Choisissez ensuite « Enregistrer les modifications ».</figcaption>
        </figure>
        <figure className="kb-figure">
          <Image src={bookmarkSearchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall recherchant pantry dinner dans tous les éléments et trouvant le lien importé vers la soupe de lentilles grâce à sa note personnelle" />
          <figcaption>Les mots surlignés proviennent de la note ajoutée à ce favori importé.</figcaption>
        </figure>
        <p>Consultez le <Link href={path("/help/search#words")}>guide de la recherche</Link> pour affiner les résultats. Si un élément a été difficile à trouver, ajoutez à sa note les mots que vous avez recherchés.</p>
      </section>
      <section id="backup">
        <h2>Sauvegarder votre bibliothèque</h2>
        <p>Les liens importés et vos modifications restent dans ce profil de navigateur, sur cet appareil. Un autre navigateur ou un autre appareil a sa propre bibliothèque. Après avoir vérifié l’importation et ajouté du contexte utile, exportez une sauvegarde Keepall.</p>
        <p>Dans Paramètres, ouvrez « Stockage et sauvegardes » et choisissez « Exporter une sauvegarde ». Conservez le fichier téléchargé ailleurs que dans l’app. Votre fichier HTML de favoris d’origine reste utile, mais il ne contient ni les notes ni l’organisation que vous avez ajoutées dans Keepall.</p>
        <p>Suivez le <Link href={path("/help/storage-and-backups#download")}>guide de sauvegarde</Link> pour garder une copie de secours, ou le <Link href={path("/help/import#backup")}>guide de restauration</Link> pour transférer votre bibliothèque vers un autre navigateur.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
