import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts.
 * Milanote facts come from milanote.com, milanote.com/plans,
 * help.milanote.com/en/articles/111395-exporting-your-work and
 * help.milanote.com/en/articles/2966365-milanote-iphone-android-apps, checked 2026-12-19.
 */
export const article: BlogArticleContent = {
  title: "Keepall vs Milanote: boards for a project or a library for your references",
  description: "How Keepall and Milanote differ for designers who collect visual references: boards, collaboration, search, offline use, price, and moving your work.",
  eyebrow: "Comparison",
  readTime: "6 min read",
  contents: [
    { href: "#boards", label: "Boards or a library" },
    { href: "#milanote", label: "Where Milanote is stronger" },
    { href: "#keepall", label: "What Keepall does differently" },
    { href: "#price", label: "Price" },
    { href: "#move", label: "Move from Milanote to Keepall" },
    { href: "#choose", label: "Which one to choose" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>One arranges ideas. The other stores what you find.</h2>
        <p>Milanote is a tool for organizing creative projects. You place notes, images, links, files, and sketches on boards, and share those boards with other people.</p>
        <p>Keepall is a personal library for references. It keeps images, links, notes, saved articles, and documents in your browser on one device, so you can find them again later.</p>
        <p>This comparison uses Milanote&apos;s own website and help pages as they read in December 2026. Check their pages for changes before you decide.</p>
      </section>
      <section id="boards">
        <h2>Boards or a library</h2>
        <p>In Milanote, you arrange things where you want them on a board. A mood board can show images, notes, and color ideas side by side, in the layout you choose. The board itself is the work.</p>
        <p>Keepall does not have a free-form board. Items appear in a grid or a list, grouped by collections and tags. You compare references in a collection, but you cannot place them freely.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall Collections overview with folder previews for Design Inspiration, Quiet spaces, and Weekend projects" />
          <figcaption>Keepall groups references in collections. It shows them in a grid or a list, not on a board.</figcaption>
        </figure>
      </section>
      <section id="milanote">
        <h2>Where Milanote is stronger</h2>
        <ul>
          <li><strong>Visual layout.</strong> Boards let you build a mood board or lay out a whole project. Keepall cannot do this.</li>
          <li><strong>Collaboration.</strong> You can invite people to edit, comment on, or view a board. The free plan has unlimited shared boards. Keepall has no sharing.</li>
          <li><strong>Devices.</strong> Milanote is an account service with mobile apps, a desktop app, and a web clipper. Your boards are on every device where you sign in. Keepall keeps one library per browser and does not sync.</li>
          <li><strong>Export for presentation.</strong> A board exports as a PDF, a PNG, a Word document, Markdown, or plain text. You can also download its images and files as a ZIP.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>What Keepall does differently</h2>
        <ul>
          <li><strong>No account and no item limit.</strong> Keepall has no plan limits. Your browser decides how much space the library can use, and Settings shows the estimate.</li>
          <li><strong>Search inside your saves.</strong> Search covers titles, your notes, tags, the text of PDFs and Markdown files, recognized image text, and articles you saved for offline reading. See the <Link href={path("/help/search#words")}>search guide</Link>.</li>
          <li><strong>Image tools on your device.</strong> Extract palette samples up to six colors from an image, and you can then search by color, such as color:blue. Read text recognizes English text in a screenshot without uploading it.</li>
          <li><strong>Offline.</strong> Once the app is cached, you can browse, search, and read your saves without a connection. Milanote&apos;s help page says its phone apps need an internet connection to view and edit boards.</li>
          <li><strong>AI agents.</strong> You can <Link href={path("/help/ai-agents#connect")}>connect an agent</Link> such as Claude Code or Codex to search your references and suggest tags or collections. By default, its changes wait for your review. Requests pass through Keepall&apos;s relay end-to-end encrypted.</li>
        </ul>
        <p>Because the library is on your device, you keep the backups. Export backup in Settings downloads one file with your items and images. See the <Link href={path("/help/storage-and-backups#download")}>backup guide</Link>.</p>
      </section>
      <section id="price">
        <h2>Price</h2>
        <p>Keepall is free and has no paid plan.</p>
        <p>Milanote&apos;s free plan includes 100 notes, images, or links, 10 file uploads, and unlimited shared boards. The paid plan is $9.99 per person a month billed yearly, or $12.50 billed monthly, with no limits on notes or uploads. A team plan is listed at $49 a month billed yearly. See the <a href="https://milanote.com/plans">plans page</a> for current details.</p>
      </section>
      <section id="move">
        <h2>Move from Milanote to Keepall</h2>
        <p>Milanote&apos;s <a href="https://help.milanote.com/en/articles/111395-exporting-your-work">export</a> runs from the Export menu at the top right of a board. Your Home board cannot be exported.</p>
        <ol>
          <li>Open a board and choose Generate ZIP from the Export menu. Milanote emails you when the file is ready.</li>
          <li>Unzip the file into a new, empty folder.</li>
          <li>In Keepall, choose Save item, then Bulk import and Import folder.</li>
          <li>Select the folder and choose Save. Its name becomes the collection.</li>
        </ol>
        <p>For the text on a board, export it as Markdown. Keepall imports the .md file as a Markdown document that you can read and search. Links inside it do not become separate link items, so save the ones you need again, for example with the <a href={CHROME_EXTENSION_URL}>Chrome extension</a>. The <Link href={path("/help/import#images")}>import guide</Link> covers folder imports.</p>
      </section>
      <section id="choose">
        <h2>Which one to choose</h2>
        <p>Choose Milanote if you need to lay out a project visually, share boards with clients, or work on them with a team.</p>
        <p>Choose Keepall if you want a private place to keep every reference you find, search them later by your notes, color, or the text in an image, and use it free with no account. You can also use both: Keepall to collect, Milanote to arrange a project.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
