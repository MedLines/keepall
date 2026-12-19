import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts.
 * Raindrop.io facts come from raindrop.io, raindrop.io/pro/buy and help.raindrop.io/export, checked 2026-12-19.
 */
export const article: BlogArticleContent = {
  title: "Keepall vs Raindrop.io: a library on your device or bookmarks in the cloud",
  description: "How Keepall and Raindrop.io differ on storage, sync, search, and price, and which one suits the way you save.",
  eyebrow: "Comparison",
  readTime: "6 min read",
  contents: [
    { href: "#storage", label: "Where your saves live" },
    { href: "#raindrop", label: "Where Raindrop.io is stronger" },
    { href: "#keepall", label: "What Keepall does differently" },
    { href: "#price", label: "Price" },
    { href: "#move", label: "Bring Raindrop.io bookmarks into Keepall" },
    { href: "#choose", label: "Which one to choose" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Two different answers to the same question</h2>
        <p>Raindrop.io and Keepall both keep links, files, and notes you want to find again. They differ most in where that library lives.</p>
        <p>Raindrop.io is a cloud service with an account. Keepall keeps your library in your browser on one device, with no account. Most of the other differences follow from that choice.</p>
        <p>This comparison uses Raindrop.io&apos;s own website and help pages as they read in December 2026. Plans and features can change, so check their pages before you decide.</p>
      </section>
      <section id="storage">
        <h2>Where your saves live</h2>
        <p>Raindrop.io describes itself as 100% cloud-based. You sign in, and your bookmarks are available on every device where you use it.</p>
        <p>Keepall stores the library in a database inside your browser. Links, notes, saved articles, images, videos, and documents stay in that browser profile on that device. Each browser, profile, and device has its own library, and there is no automatic sync.</p>
        <p>To move a Keepall library, you export a backup file and import it somewhere else. That copies the library once. It does not keep two libraries in step. The <Link href={path("/help/storage-and-backups#storage")}>storage guide</Link> explains this in detail.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall library showing images, Markdown and text notes, a saved link, collections, and tags in one grid" />
          <figcaption>A Keepall library holds links, notes, images, and documents. All of it is stored in this browser.</figcaption>
        </figure>
      </section>
      <section id="raindrop">
        <h2>Where Raindrop.io is stronger</h2>
        <p>If you need the same bookmarks on your phone and your computer, Raindrop.io does that for you. Keepall does not.</p>
        <ul>
          <li><strong>Sync and apps.</strong> Raindrop.io lists apps for Windows, Mac, iPhone, iPad, and Android, and extensions for Chrome, Firefox, Safari, and Edge. Keepall Capture is a Chrome extension for computers. On a phone, you open Keepall in the browser or add it to your Home Screen.</li>
          <li><strong>Sharing and collaboration.</strong> Raindrop.io lets you invite members to a collection, free on both its Free and Pro plans. You can set who can access a collection and publish it as a public page. Keepall has no sharing. It is a personal library.</li>
          <li><strong>Highlights and reminders.</strong> Raindrop.io has highlights on its free plan, and reminders and annotations on Pro. Keepall has personal notes on each item, but no highlights or reminders.</li>
          <li><strong>Integrations.</strong> Raindrop.io lists an API and many integrations with other services. Keepall has none of these. It can connect to an AI agent on your computer.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>What Keepall does differently</h2>
        <p>Keepall is built for one person who wants the library on their own device.</p>
        <ul>
          <li><strong>No account.</strong> Open the app and start saving. There is no sign-up and no password.</li>
          <li><strong>Search inside your saves.</strong> Search covers titles, notes, tags, saved article text, document contents, and text recognized in images. See the <Link href={path("/help/search#words")}>search guide</Link>.</li>
          <li><strong>Image tools on the device.</strong> Read text recognizes English text in a screenshot without uploading it. Extract palette lets you search images by color. The <Link href={path("/help/images-and-videos#image-text")}>images guide</Link> covers both.</li>
          <li><strong>Offline reading.</strong> Save for offline keeps a readable copy of an article. Once the app is cached, you can browse, search, and read your saves without a connection. See <Link href={path("/help/offline#available")}>what works offline</Link>.</li>
          <li><strong>Backups you hold.</strong> Export backup downloads one file with your items and media. In a supported browser, folder backups save a copy to a folder you choose about every 30 minutes while Keepall is open.</li>
        </ul>
        <p>Some features still use the internet. Link previews and article capture send the link address to Keepall&apos;s server, which fetches the public page. Your notes, tags, and collections are not sent.</p>
      </section>
      <section id="price">
        <h2>Price</h2>
        <p>Keepall is free and has no paid plan.</p>
        <p>Raindrop.io has a free plan with unlimited bookmarks, collections, and devices, and 100 MB of uploads each month. Pro adds full-text search, permanent copies of pages, daily backups, an AI assistant, and 10 GB of uploads each month. Raindrop.io bills Pro monthly or yearly. See their <a href="https://raindrop.io/pro/buy">plans page</a> for the current price.</p>
      </section>
      <section id="move">
        <h2>Bring Raindrop.io bookmarks into Keepall</h2>
        <p>Raindrop.io exports bookmarks as an HTML file in the same format browsers use. Keepall imports that format with Import browser bookmarks. Folders in the file become collections.</p>
        <ol>
          <li>In the Raindrop.io web or desktop app, export a collection or your whole account as HTML. Their <a href="https://help.raindrop.io/export">export guide</a> shows the steps and notes that the Android app can&apos;t export yet.</li>
          <li>In Keepall, choose Save item, then Bulk import and Import browser bookmarks.</li>
          <li>Select the HTML file and choose Import bookmarks.</li>
          <li>Read the added, merged, and skipped totals, then open a familiar collection to check it.</li>
        </ol>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Import browser bookmarks dialog with choices for how browser folders update Keepall collections" />
          <figcaption>The same import reads browser exports and other bookmark HTML files.</figcaption>
        </figure>
        <p>The import brings in addresses, titles, and folders. Keep your Raindrop.io export until you have checked the result. The <Link href={path("/help/import#bookmarks")}>import guide</Link> explains each folder option.</p>
      </section>
      <section id="choose">
        <h2>Which one to choose</h2>
        <p>Choose Raindrop.io if you need your bookmarks on several devices, want native phone apps, or share collections with other people.</p>
        <p>Choose Keepall if you work mostly on one computer, want no account, and want your library stored on your device. Add the <a href={CHROME_EXTENSION_URL}>Chrome extension</a> to save pages, images, and passages while you browse, and export a backup after important additions.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
