import Image from "next/image";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts.
 * Are.na facts come from are.na, are.na/editorial/supporter-to-plus-plus,
 * help.are.na/docs/getting-started/premium-features, …/channels, …/connections and
 * …/channels/settings-and-export, checked 2026-12-19.
 */
export const article: BlogArticleContent = {
  title: "Keepall vs Are.na: a shared network of channels or a private library on your device",
  description: "How Keepall and Are.na differ for designers who collect visual references: community, search, storage, price, and moving your blocks.",
  eyebrow: "Comparison",
  readTime: "6 min read",
  contents: [
    { href: "#model", label: "Two ideas of a reference library" },
    { href: "#arena", label: "Where Are.na is stronger" },
    { href: "#keepall", label: "What Keepall does differently" },
    { href: "#price", label: "Price" },
    { href: "#move", label: "Move from Are.na to Keepall" },
    { href: "#choose", label: "Which one to choose" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Both collect references. Only one is a network.</h2>
        <p>Many designers keep their references on Are.na. Images, links, notes, and files go into channels, and other people can see and connect them.</p>
        <p>Keepall is a personal library. It keeps your references in your browser on one device, with no account, and nobody else sees them.</p>
        <p>This comparison uses Are.na&apos;s own website and help pages as they read in December 2026. Check their pages for changes before you decide.</p>
      </section>
      <section id="model">
        <h2>Two ideas of a reference library</h2>
        <p>On Are.na, each thing you save is a block, and blocks live in channels. A channel can be private, closed, or open. Private channels are visible only to you and your collaborators. Closed channels are visible to everyone, but only you and your collaborators can add to them. Anyone with an account can add to an open channel.</p>
        <p>When you find a block on Are.na that fits one of your channels, you connect it. The same material can then sit in several contexts, yours and other people&apos;s. Are.na calls these connections.</p>
        <p>Keepall has collections and tags. An item belongs to one collection and can have several tags. Nothing is shared, and there are no other users to find.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall's Design Inspiration collection showing saved layout references, typography, and room photographs in a grid" />
          <figcaption>A Keepall collection of design references. It is stored in this browser and only you can see it.</figcaption>
        </figure>
      </section>
      <section id="arena">
        <h2>Where Are.na is stronger</h2>
        <ul>
          <li><strong>Community.</strong> You can search your own channels, your network, or all of Are.na. Finding other people&apos;s channels is a large part of how designers use it. Are.na also publishes an editorial section with essays and interviews.</li>
          <li><strong>Connections.</strong> You can connect blocks that other people saved into your own channels. Keepall has nothing like this.</li>
          <li><strong>Collaboration.</strong> You can add collaborators to a channel, and groups can own channels. Keepall has no sharing.</li>
          <li><strong>Devices.</strong> Are.na is an account service, so your channels are on every device where you sign in. It lists apps for iOS and Android and a browser extension. Keepall keeps one library per browser and does not sync.</li>
          <li><strong>A public portfolio of taste.</strong> Closed and open channels are visible to everyone. If you want people to see what you collect, Are.na does that. Keepall does not publish anything.</li>
        </ul>
        <p>Are.na says it has no ads and no personalized recommendations. Its members fund it through paid plans.</p>
      </section>
      <section id="keepall">
        <h2>What Keepall does differently</h2>
        <ul>
          <li><strong>No account.</strong> You open Keepall and start saving. The library stays in your browser&apos;s storage on this device.</li>
          <li><strong>Image tools on your device.</strong> Extract palette samples up to six colors from an image. You can copy a hex code or search your images by color, such as color:#FF5A1F. Read text recognizes English text in a screenshot without uploading it. See the <Link href={path("/help/images-and-videos#palette")}>images guide</Link>.</li>
          <li><strong>Search inside your saves.</strong> Search covers titles, your notes, tags, captions, source addresses, the text of PDFs and Markdown files, recognized image text, and articles you saved for offline reading. See the <Link href={path("/help/search#words")}>search guide</Link>.</li>
          <li><strong>Offline.</strong> Once the app is cached, you can browse, search, and read your references without a connection.</li>
          <li><strong>AI agents.</strong> You can <Link href={path("/help/ai-agents#connect")}>connect an agent</Link> such as Claude Code or Codex. It can search your references, look at the images, and suggest tags or collections for you to review. Requests pass through Keepall&apos;s relay end-to-end encrypted. What the agent reads goes to its AI provider.</li>
        </ul>
        <p>Because the library is on your device, you keep the backups. Export backup in Settings downloads one file with your items and images. The <Link href={path("/help/storage-and-backups#download")}>backup guide</Link> explains how.</p>
      </section>
      <section id="price">
        <h2>Price</h2>
        <p>Keepall is free and has no paid plan.</p>
        <p>Are.na&apos;s free Guest plan allows up to 200 connections, according to its help pages. Premium costs $7 a month or $70 a year. It adds unlimited blocks, reader mode for link blocks, full-text search of that text, and a table view. Plus Plus costs $150 a year and is meant for heavy use. See <a href="https://www.are.na">are.na</a> for current details.</p>
      </section>
      <section id="move">
        <h2>Move from Are.na to Keepall</h2>
        <p>Are.na&apos;s help pages say you can download a channel from its More menu with Download channel. They do not describe what the download contains, so check the files before you delete anything.</p>
        <ol>
          <li>Download a channel and put the files you want in a new folder.</li>
          <li>In Keepall, choose Save item, then Bulk import and Import folder.</li>
          <li>Select the folder. Its name becomes the collection. Choose Save.</li>
        </ol>
        <p>Keepall imports images, MP4 and WebM videos, PDFs, and Markdown and text files. Links need to be saved again, for example with the <a href={CHROME_EXTENSION_URL}>Chrome extension</a>. The <Link href={path("/help/import#images")}>import guide</Link> covers folder imports.</p>
      </section>
      <section id="choose">
        <h2>Which one to choose</h2>
        <p>Choose Are.na if you want to find references through other people, share channels, work with collaborators, or reach your collection from your phone.</p>
        <p>Choose Keepall if your references are for you alone, you want them on your own device with no account, and you want to search them by color, by your notes, or by the text in a screenshot. You can also use both: Are.na for public research, Keepall for private project work.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
