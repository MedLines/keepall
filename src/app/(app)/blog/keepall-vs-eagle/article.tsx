import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/**
 * English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts.
 * Eagle facts come from en.eagle.cool, en.eagle.cool/store, en.eagle.cool/download, en.eagle.cool/extensions
 * and en.eagle.cool/support/article/export-folder-from-eagle-libraries-to-your-computer, checked 2026-12-19.
 */
export const article: BlogArticleContent = {
  title: "Keepall vs Eagle: a desktop asset manager or a library in your browser",
  description: "How Keepall and Eagle differ for designers who collect visual references: file formats, plugins, image tools, platforms, price, and moving your assets.",
  eyebrow: "Comparison",
  readTime: "6 min read",
  contents: [
    { href: "#local", label: "Both keep your library on your computer" },
    { href: "#eagle", label: "Where Eagle is stronger" },
    { href: "#keepall", label: "What Keepall does differently" },
    { href: "#price", label: "Price" },
    { href: "#move", label: "Move from Eagle to Keepall" },
    { href: "#choose", label: "Which one to choose" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Two local libraries, built for different work</h2>
        <p>Eagle is a desktop app for designers. It stores images, design files, and other assets, and lets you tag, sort, and search them.</p>
        <p>Keepall is a library that runs in your browser. It keeps references, links, notes, saved articles, and documents, with image tools for color and text.</p>
        <p>This comparison uses Eagle&apos;s own website and help pages as they read in December 2026. Check their pages for changes before you decide.</p>
      </section>
      <section id="local">
        <h2>Both keep your library on your computer</h2>
        <p>Neither one needs a cloud account to hold your library. Eagle keeps it in folders on your computer. To use it on more than one computer, Eagle suggests putting the library in a folder that a cloud sync service keeps up to date.</p>
        <p>Keepall keeps the library in your browser&apos;s storage on one device. There is no sync. To move it, you export a backup file and import it somewhere else. The <Link href={path("/help/storage-and-backups#storage")}>storage guide</Link> explains how this works.</p>
      </section>
      <section id="eagle">
        <h2>Where Eagle is stronger</h2>
        <p>If your library is mostly design files, Eagle does more with them.</p>
        <ul>
          <li><strong>File formats.</strong> Eagle says it previews more than 100 formats. Keepall saves PNG, JPEG, GIF, WebP, and AVIF images, MP4 and WebM videos, PDFs, and Markdown and text files. It does not keep design source files.</li>
          <li><strong>Plugins.</strong> Eagle has a plugin center with tools such as a background remover, a format converter, an image compressor, and an AI image enlarger. Keepall has no plugins.</li>
          <li><strong>AI search and actions.</strong> Eagle lists AI search by description, color, or similar images, and AI actions that tag, rename, or file many assets with rules you set. Keepall has no automatic tagging.</li>
          <li><strong>Saving from the browser.</strong> Eagle&apos;s extension works in Chrome, Edge, Safari, and Firefox and saves to the Eagle app. It includes batch saving and screenshots. Keepall Capture is a Chrome extension.</li>
          <li><strong>Locked folders.</strong> Eagle can lock private folders with a password. Keepall has no password lock.</li>
        </ul>
        <p>Eagle also lists an MCP server, so AI agents can work with your library. Keepall has the same kind of access, described below.</p>
      </section>
      <section id="keepall">
        <h2>What Keepall does differently</h2>
        <ul>
          <li><strong>Nothing to install.</strong> Keepall runs in the browser. On a phone, you can open it in the browser or <Link href={path("/help/install-keepall#choose")}>add it to your Home Screen</Link>. Eagle&apos;s download page lists Windows and macOS, with Linux planned for Eagle 5. It does not list a phone app.</li>
          <li><strong>More than images.</strong> Save links with a note, keep a readable copy of an article for offline reading, and read PDFs and Markdown files beside your images.</li>
          <li><strong>Palettes and screenshot text.</strong> Extract palette samples up to six colors on your device. Read text recognizes English text in a screenshot without uploading it. You can then search by color or by the words in the image.</li>
          <li><strong>AI agents.</strong> You can <Link href={path("/help/ai-agents#connect")}>connect an agent</Link> such as Claude Code or Codex to search your library and look at images. By default, its changes wait for your review. Requests pass through Keepall&apos;s relay end-to-end encrypted.</li>
        </ul>
        <figure className="kb-figure kb-figure-reader">
          <Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Keepall's Palette and Screenshot text cards showing extracted color swatches and recognized English text" />
          <figcaption>Extract palette and Read text save their results below the image. Both run on your device.</figcaption>
        </figure>
      </section>
      <section id="price">
        <h2>Price</h2>
        <p>Keepall is free and has no paid plan.</p>
        <p>Eagle is a one-time purchase with no subscription. One license covers two computers, on macOS or Windows, and includes later updates. There is a free 30-day trial with all features. See the <a href="https://en.eagle.cool/store">Eagle store</a> for the current price.</p>
      </section>
      <section id="move">
        <h2>Move from Eagle to Keepall</h2>
        <p>Eagle can export a folder to your computer. In Eagle, right-click the folder, choose Export Files, then Export to Computer. Subfolders keep their structure.</p>
        <ol>
          <li>Export one Eagle folder to a new, empty folder.</li>
          <li>In Keepall, choose Save item, then Bulk import and Import folder.</li>
          <li>Select the exported folder and choose Save.</li>
        </ol>
        <p>Keepall puts everything from one import into a single collection named after the folder. To keep several collections, import each Eagle folder on its own. Keepall reads the files only, so tags and notes you added in Eagle do not come across. File types Keepall does not support stay in Eagle. The <Link href={path("/help/import#images")}>import guide</Link> lists the limits.</p>
      </section>
      <section id="choose">
        <h2>Which one to choose</h2>
        <p>Choose Eagle if you manage design files and large image sets on a computer, and want plugins and many file formats.</p>
        <p>Choose Keepall if you collect references from the web, want links, notes, and articles in the same place as images, and want it free in the browser. Add the <a href={CHROME_EXTENSION_URL}>Chrome extension</a> to save images and pages while you browse.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
