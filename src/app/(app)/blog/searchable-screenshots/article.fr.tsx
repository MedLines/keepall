import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Retrouver des captures d’écran grâce à leur texte et à leurs couleurs",
  description: "Rendez le texte en anglais de vos captures d’écran accessible à la recherche, extrayez des couleurs utiles et prévisualisez les images enregistrées dans Keepall.",
  eyebrow: "Captures d’écran",
  readTime: "4 min de lecture",
  contents: [
    { href: "#text", label: "Reconnaître le texte de la capture" },
    { href: "#find", label: "Rechercher des mots présents dans l’image" },
    { href: "#palette", label: "Extraire une palette et rechercher par couleur" },
    { href: "#preview", label: "Afficher l’aperçu des résultats" },
    { href: "#backup", label: "Sauvegarder les images et les résultats" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Enregistrez les captures que vous comptez réutiliser</h2>
        <p>Une capture d’écran peut contenir une instruction utile, un numéro de reçu ou un détail de mise en page. Plus tard, vous vous souviendrez peut-être mieux de ses mots ou de ses couleurs que de son nom de fichier. Keepall peut reconnaître le texte en anglais des images et extraire une palette de couleurs, pour que vous puissiez rechercher ces détails.</p>
        <p>Commencez par une capture dont vous avez besoin pour une tâche en cours. Choisissez « Enregistrer un élément », puis « Ajouter des fichiers », ou collez l’image avec Ctrl/⌘ + V. Ajoutez un lien source si elle provient d’un site web, et une courte note qui explique pourquoi vous l’avez enregistrée. Choisissez une collection et enregistrez.</p>
      </section>
      <section id="text">
        <h2>Reconnaître le texte de la capture</h2>
        <ol>
          <li>Ouvrez l’image enregistrée et son menu à trois points.</li>
          <li>Choisissez « Extraire le texte ». La progression s’affiche pendant la reconnaissance ; « Annuler » l’interrompt.</li>
          <li>Vérifiez le résultat, que vous pouvez sélectionner, dans la carte « Texte de la capture d’écran » sous l’image.</li>
          <li>Utilisez le bouton de copie si vous avez besoin du texte ailleurs.</li>
        </ol>
        <p>La reconnaissance s’effectue sur votre appareil. À la première utilisation, le moteur et les données pour l’anglais nécessitent une connexion à Keepall. Leur utilisation hors ligne par la suite dépend de la conservation de ces fichiers par votre navigateur. Le texte déjà reconnu reste dans la bibliothèque locale.</p>
        <p>Des images plus nettes et des recadrages plus serrés donnent généralement de meilleurs résultats. Comparez les chiffres et les formulations importantes avec l’image d’origine. Si la reconnaissance échoue, choisissez « Réessayer d’extraire le texte ». Utilisez « Extraire à nouveau le texte » pour actualiser un résultat existant.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Les cartes Palette et Texte de la capture d’écran de Keepall, avec les nuances de couleur extraites et le texte anglais reconnu" /><figcaption>Les outils d’image enregistrent une palette et le texte reconnu sous l’image. Vérifiez le texte avant de vous y fier.</figcaption></figure>
        <p>Le <Link href={path("/help/images-and-videos#image-text")}>guide du texte des images</Link> présente les commandes et leurs limites. Cet outil reconnaît le texte en anglais des images. Il ne reconnaît pas les pages PDF numérisées et ne transcrit pas l’audio des vidéos.</p>
      </section>
      <section id="find">
        <h2>Rechercher des mots présents dans l’image</h2>
        <p>Revenez à la bibliothèque et recherchez un mot visible dans le texte reconnu. L’exemple ci-dessus contient « FIELD NOTES ». La recherche « field notes » trouve cette image ainsi que les fichiers qui contiennent les mêmes mots.</p>
        <figure className="kb-figure"><Image src={searchImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Une recherche de field notes dans Keepall affichant un extrait Image text sur la capture correspondante, à côté de résultats Markdown et PDF" /><figcaption>L’extrait Image text montre une correspondance issue de la reconnaissance, même si la capture s’intitule Sunday studio.</figcaption></figure>
        <p>Utilisez le filtre par type pour limiter les résultats aux images, ou ouvrez la collection où vous avez enregistré la capture. La recherche respecte les filtres de collection, d’étiquette et de type actifs. Vérifiez-les s’il manque un résultat attendu.</p>
        <p>Découvrez comment <Link href={path("/help/search#words")}>rechercher des mots enregistrés</Link> et <Link href={path("/help/search#scope")}>modifier la portée de la recherche</Link>.</p>
      </section>
      <section id="palette">
        <h2>Extraire une palette et rechercher par couleur</h2>
        <p>Ouvrez le menu à trois points de l’image et choisissez « Extraire la palette ». Keepall échantillonne localement jusqu’à six couleurs dominantes. Sélectionnez une nuance dans la carte « Palette » pour copier son code hexadécimal.</p>
        <p>Pour trouver des couleurs proches, faites un clic droit sur une nuance et choisissez « Rechercher des couleurs proches dans la bibliothèque ». Vous pouvez aussi saisir une requête dans la recherche de la bibliothèque :</p>
        <ul>
          <li><code>color:red</code> trouve les images d’une grande famille de rouges.</li>
          <li><code>color:#B34632</code> trouve des nuances proches de la teinte rougeâtre visible dans la palette de cet exemple.</li>
          <li><code>color:red reçu</code> exige à la fois une couleur correspondante et le mot reçu quelque part dans l’élément.</li>
        </ul>
        <p>Seules les images dont la palette a été extraite peuvent correspondre à une requête de couleur. Extrayez d’abord les palettes des images que vous voulez comparer. Consultez <Link href={path("/help/images-and-videos#palette")}>les commandes de palette</Link> et <Link href={path("/help/search#colors")}>la recherche par couleur</Link>.</p>
      </section>
      <section id="preview">
        <h2>Afficher l’aperçu des résultats</h2>
        <p>Choisissez « Aperçu » à côté des commandes de grille et de liste, ou choisissez « Aperçu » dans le menu d’un élément. Utilisez « Retour » et « Suivant » pour comparer les éléments enregistrés dans l’ordre actuel des résultats.</p>
        <p>Pour une longue capture, choisissez « Défiler » pour la lire sur toute la largeur disponible. Choisissez « Ajuster » pour voir l’image entière. Les boutons de la galerie parcourent les images d’un même élément ; « Retour » et « Suivant » passent d’un élément enregistré à l’autre. Échap ferme l’aperçu et vous ramène à la bibliothèque.</p>
        <p>Consultez le <Link href={path("/help/preview#content")}>guide de l’aperçu des images</Link> pour les commandes. Une fois la capture trouvée, ajoutez à sa note personnelle les mots qui auraient facilité la recherche.</p>
      </section>
      <section id="backup">
        <h2>Sauvegarder les images et les résultats</h2>
        <p>Les sauvegardes Keepall contiennent les images enregistrées d’origine, les palettes et le texte reconnu. Après avoir ajouté ou analysé un lot utile, ouvrez Paramètres, choisissez « Stockage et sauvegardes », puis « Exporter une sauvegarde ». Conservez le fichier en dehors de l’app.</p>
        <p>Chaque image d’une galerie conserve sa propre analyse. Remplacer ou supprimer l’original supprime aussi sa palette et son texte reconnu. Suivez le <Link href={path("/help/storage-and-backups#download")}>guide de sauvegarde</Link> avant d’effacer les données du navigateur ou de déplacer votre bibliothèque.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
