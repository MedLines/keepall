import Image from "next/image";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts.
 * mymind facts come from mymind.com, mymind.com/pricing, mymind.com/manifesto and
 * mymind.helpscoutdocs.com/article/18-can-i-export, checked 2026-12-19.
 */
export const article: BlogArticleContent = {
  title: "Keepall vs mymind: organize your library yourself or let AI sort it",
  description: "How Keepall and mymind differ on organizing, search, storage, platforms, and price, and who each one suits.",
  eyebrow: "Comparison",
  readTime: "6 min read",
  contents: [
    { href: "#organize", label: "Sorting by AI or by you" },
    { href: "#search", label: "Search and images" },
    { href: "#storage", label: "Where your saves live" },
    { href: "#price", label: "Price" },
    { href: "#move", label: "Move from mymind to Keepall" },
    { href: "#choose", label: "Which one to choose" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Both keep your saves private, in different ways</h2>
        <p>mymind and Keepall are personal places for links, notes, images, and articles. Neither has social features.</p>
        <p>They differ in two ways. On mymind&apos;s AI plans, AI sorts and tags your saves, and mymind syncs them across your devices. Keepall leaves the organizing to you and keeps the library on one device.</p>
        <p>This comparison uses mymind&apos;s own website and help pages as they read in December 2026. Check their pages for changes before you decide.</p>
      </section>
      <section id="organize">
        <h2>Sorting by AI or by you</h2>
        <p>mymind says &quot;folders are dead.&quot; On its Student of Life and Mastermind plans, AI tags and groups what you save, including AI image tagging and Smart Spaces, which gather related saves. Only Mastermind adds AI summaries of articles and PDFs. The Bookmarker plan has no AI features.</p>
        <p>Keepall has no automatic tagging. You file saves into collections and add tags yourself, and new saves wait in Unsorted until you decide. This takes more effort. In return, the structure is the one you chose and you can predict it.</p>
        <p>If you want help, you can <Link href={path("/help/ai-agents#connect")}>connect an AI agent</Link> such as Claude Code or Codex. It can search your library and suggest tags or collections. By default, its changes wait for your review. What the agent reads goes to its AI provider.</p>
      </section>
      <section id="search">
        <h2>Search and images</h2>
        <p>mymind describes search by keyword, color, brand, or date. Student of Life and Mastermind include text recognition in images.</p>
        <p>Keepall searches titles, notes, tags, saved articles, document contents, and text recognized in images. Read text recognizes English text in a screenshot on your device, without uploading the image. After Extract palette, you can search images by color, such as color:red. See the <Link href={path("/help/search#colors")}>search guide</Link>.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall search for field notes matching a title, a Markdown file, recognized image text, and a PDF's contents" />
          <figcaption>One search finds matching words in titles, file contents, and text read from an image.</figcaption>
        </figure>
        <p>In Keepall, text recognition and color analysis start only when you choose them for an image. They are not automatic.</p>
      </section>
      <section id="storage">
        <h2>Where your saves live</h2>
        <p>mymind is an account service that syncs across devices. It lists apps for iPhone, Android, and macOS, and browser extensions for Chrome, Brave, Edge, and Safari. Its manifesto promises no ads and no collaboration.</p>
        <p>Keepall stores the library in your browser on one device, with no account. Each browser and device has its own library, and there is no automatic sync. The <a href={CHROME_EXTENSION_URL}>Chrome extension</a> works on computers. On a phone, you open Keepall in the browser or <Link href={path("/help/install-keepall#choose")}>add it to your Home Screen</Link>.</p>
        <p>Because the library is on your device, you are responsible for backups. Export backup in Settings downloads one file with your items and media. The <Link href={path("/help/storage-and-backups#download")}>backup guide</Link> explains how to keep a copy somewhere else.</p>
      </section>
      <section id="price">
        <h2>Price</h2>
        <p>Keepall is free.</p>
        <p>mymind lists four plans on its pricing page. The Bookmarker is $4.99 a month, with no AI features. Student of Life is $7.99 a month or $79 a year. Mastermind is $12.99 a month or $129 a year. The first three plans have no card limit. A fourth plan, Newton, is listed as not yet available. See the <a href="https://mymind.com/pricing">pricing page</a> for current details.</p>
      </section>
      <section id="move">
        <h2>Move from mymind to Keepall</h2>
        <p>mymind&apos;s <a href="https://mymind.helpscoutdocs.com/article/18-can-i-export">export</a> runs from your Account page in desktop Chrome or Edge. It saves your images and PDFs as files in a folder you choose. Your notes, quotes, links, and highlights go into one file, cards.csv.</p>
        <ol>
          <li>Export your mind into a new, empty folder.</li>
          <li>In Keepall, choose Save item, then Bulk import and Import folder.</li>
          <li>Select the export folder and choose Save.</li>
        </ol>
        <p>Keepall imports the images and PDFs. It cannot import cards.csv, so links and notes from that file need to be saved again. The <Link href={path("/help/import#images")}>import guide</Link> covers folder imports.</p>
      </section>
      <section id="choose">
        <h2>Which one to choose</h2>
        <p>Choose mymind if you want an AI plan to sort and tag your saves, use an iPhone or Android phone as much as a computer, or want AI summaries on Mastermind.</p>
        <p>Choose Keepall if you prefer to organize your own library, work mostly on one computer, and want it free and on your device.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
