import Image from "next/image";
import articleImage from "../../../../../public/marketing/app-article-reader-detail.webp";
import pdfImage from "../../../../../public/marketing/app-pdf-reader-detail.webp";
import markdownImage from "../../../../../public/marketing/app-markdown-document-detail.webp";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import previewImage from "../../../../../public/marketing/app-preview-document.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** French translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Réunir vos recherches de projet et vos propres notes",
  description: "Enregistrez des articles, importez des PDF et des fichiers Markdown, et notez ce que chaque source implique pour votre projet, dans une seule collection Keepall.",
  eyebrow: "Recherche de projet",
  readTime: "5 min de lecture",
  contents: [
    { href: "#articles", label: "Enregistrer l’article à lire" },
    { href: "#files", label: "Importer des PDF et des fichiers Markdown" },
    { href: "#notes", label: "Garder vos conclusions à part" },
    { href: "#search", label: "Retrouver un passage et comparer les sources" },
    { href: "#backup", label: "Sauvegarder vos recherches" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Rassemblez les sources d’une même question</h2>
        <p>Aménager un coin lecture peut demander un article sur l’éclairage, un PDF avec des mesures et un plan en Markdown que vous avez rédigé vous-même. Rangez-les dans une même collection de projet pour comparer les sources avec vos décisions.</p>
        <p>Commencez par une note qui pose la question, par exemple « Où placer le bureau, et quel éclairage lui faut-il ? » Dans « Enregistrer un élément », saisissez un nom de collection, choisissez « Créer une collection », puis enregistrez. Choisissez cette collection pour les sources que vous ajouterez ensuite.</p>
      </section>
      <section id="articles">
        <h2>Enregistrer l’article à lire</h2>
        <ol>
          <li>Choisissez « Enregistrer un élément » et collez l’adresse de la page.</li>
          <li>Sélectionnez votre collection de projet, ajoutez une note qui explique l’intérêt de cette source, puis enregistrez.</li>
          <li>Ouvrez le menu du lien enregistré et choisissez « Ouvrir l’élément complet ».</li>
          <li>Choisissez « Enregistrer pour lire hors ligne » et attendez que l’article enregistré apparaisse.</li>
        </ol>
        <p>La capture d’article nécessite une connexion à Internet. Elle récupère la page publique via le serveur de Keepall et conserve une copie lisible dans votre bibliothèque. Certaines pages exigent une connexion à un compte ou bloquent la capture. En cas d’échec, le lien et votre note restent enregistrés.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={articleImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Le lecteur d’articles enregistrés de Keepall avec la source, l’auteur, le texte de l’article, une photo intégrée et la commande Mettre à jour l’article enregistré" /><figcaption>Un article enregistré dans la mise en page de lecture de Keepall. « Ouvrir l’original » renvoie au site source.</figcaption></figure>
        <p>Consultez <Link href={path("/help/saved-articles#capture")}>le guide des articles enregistrés</Link> pour la capture et ses limites. Un article enregistré conserve le contenu lisible ; il n’archive ni les outils interactifs du site ni sa mise en page d’origine.</p>
      </section>
      <section id="files">
        <h2>Importer des PDF et des fichiers Markdown</h2>
        <p>Choisissez « Enregistrer un élément », puis « Ajouter des fichiers » pour sélectionner un PDF, un fichier texte UTF-8 ou un fichier Markdown. Choisissez votre collection de projet et enregistrez. Utilisez « Importation groupée » pour plusieurs fichiers ou un dossier.</p>
        <p>Ouvrez le menu d’un PDF et choisissez « Ouvrir l’élément complet ». Utilisez « Pages » pour lire une page à la fois ou « Continu » pour lire en continu. Le menu de zoom permet de choisir « Ajuster à la largeur » ou un pourcentage. Vous pouvez rechercher dans les PDF dont le texte est sélectionnable ; les pages numérisées s’affichent, mais Keepall n’en reconnaît pas le texte.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={pdfImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Un PDF enregistré localement dans Keepall, avec les commandes Pages, Continu, la navigation entre les pages et Ajuster à la largeur au-dessus de la page" /><figcaption>Le lecteur PDF garde la navigation entre les pages et le zoom au-dessus de votre fichier enregistré.</figcaption></figure>
        <p>Le Markdown est utile pour un plan que vous révisez au fil de vos lectures. Keepall affiche les titres, les listes, les tableaux et le code. Utilisez « Modifier » pour changer le texte enregistré. Ces modifications concernent la copie de Keepall ; le fichier d’origine sur votre appareil reste inchangé.</p>
        <figure className="kb-figure"><Image src={markdownImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Un plan Markdown importé, affiché dans Keepall avec des titres, une liste, un tableau et un bloc de code" /><figcaption>Un plan Markdown importé dans Keepall. « Télécharger le fichier » inclut les modifications apportées à cette copie enregistrée.</figcaption></figure>
        <p>Le <Link href={path("/help/documents#import")}>guide des documents</Link> présente les limites de fichiers. Le Markdown importé ne charge ni les images distantes ni le HTML intégré.</p>
      </section>
      <section id="notes">
        <h2>Garder vos conclusions à part</h2>
        <p>Utilisez l’action « Modifier » d’un élément pour ajouter une note personnelle. Décrivez en quoi la source change votre plan, par exemple « Vérifier si la lampe de bureau éclaire jusqu’au bord arrière de la table ». Cette note reste séparée du contenu de l’article ou du document.</p>
        <p>Gardez les décisions qui concernent tout le projet dans une note indépendante, dans la même collection. Notez la décision, la source qui l’appuie et toute question encore en suspens. Mettez-la à jour après vos lectures plutôt que d’y copier chaque passage.</p>
        <p>Découvrez <Link href={path("/help/notes#personal-notes")}>les notes personnelles sur les éléments enregistrés</Link> et comment <Link href={path("/help/notes#write")}>rédiger une note indépendante</Link>.</p>
      </section>
      <section id="search">
        <h2>Retrouver un passage et comparer les sources</h2>
        <p>Ouvrez la collection du projet et recherchez des mots du passage dont vous vous souvenez. La recherche porte sur les notes personnelles, les articles enregistrés, le Markdown et le texte sélectionnable des PDF. Les extraits indiquent d’où vient chaque correspondance. La recherche peut prendre plus de temps dans les fichiers volumineux.</p>
        <figure className="kb-figure"><Image src={searchImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Résultats de recherche Keepall pour field notes, avec des correspondances surlignées dans un fichier Markdown, un PDF et le texte reconnu d’une image" /><figcaption>La recherche field notes trouve le texte des fichiers enregistrés en plus des titres. Les extraits identifient le contenu correspondant.</figcaption></figure>
        <p>Choisissez « Aperçu » pour parcourir vos résultats actuels avec « Retour » et « Suivant ». Les notes et les documents se lisent dans l’aperçu. Pour un article enregistré, choisissez « Ouvrir l’élément complet » pour lire son texte.</p>
        <figure className="kb-figure"><Image src={previewImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Un document Markdown dans l’aperçu rapide de Keepall, avec Retour, Suivant et Ouvrir l’élément complet en dessous" /><figcaption>L’aperçu affiche un document par-dessus la bibliothèque, pour que vous puissiez revenir aux mêmes résultats.</figcaption></figure>
        <p>S’il manque quelque chose, vérifiez les filtres de collection, d’étiquette et de type. Le <Link href={path("/help/search#scope")}>guide sur la portée de la recherche</Link> explique comment l’élargir, et le <Link href={path("/help/preview#content")}>guide de l’aperçu</Link> indique quels contenus vous pouvez y lire.</p>
      </section>
      <section id="backup">
        <h2>Sauvegarder vos recherches</h2>
        <p>Après avoir importé des sources ou fait des modifications importantes, ouvrez Paramètres, choisissez « Stockage et sauvegardes », puis « Exporter une sauvegarde ». Conservez le fichier téléchargé en dehors de l’app. Il contient les articles enregistrés, les documents et leurs modifications, ainsi que vos notes personnelles.</p>
        <p>Votre bibliothèque se trouve dans ce profil de navigateur, sur cet appareil. Avant de changer de navigateur ou d’effacer les données du site, suivez le <Link href={path("/help/storage-and-backups#download")}>guide de sauvegarde</Link>. Importer une sauvegarde sur un autre appareil y transfère une copie ; les deux bibliothèques ne restent pas synchronisées.</p>
        <Link href="/" className="ka-button">Ouvrir votre bibliothèque</Link>
      </section>
    </>
  ),
};
