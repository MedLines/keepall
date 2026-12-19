import Image from "next/image";
import libraryImage from "../../../../../public/marketing/app-library.webp";
import backupImage from "../../../../../public/marketing/app-backup.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** English. A translation copies this file to article.fr.tsx and is mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "A bookmark manager that keeps your library on your device",
  description: "What it means to keep bookmarks, notes, and files in your own browser, what you give up, and how Keepall handles backups.",
  eyebrow: "Local-first",
  readTime: "5 min read",
  contents: [
    { href: "#local", label: "What local-first means here" },
    { href: "#why", label: "Why keep it on your device" },
    { href: "#tradeoffs", label: "What you give up" },
    { href: "#internet", label: "What still uses the internet" },
    { href: "#backup", label: "Keep a backup" },
    { href: "#start", label: "Start a library" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>A library without an account</h2>
        <p>Most bookmark managers store your saves on their servers. You sign in, and the service keeps your library for you.</p>
        <p>Keepall works the other way. Your links, notes, articles, images, videos, and documents are stored in your browser, on your device. There is no account to create and no sign-in.</p>
      </section>
      <section id="local">
        <h2>What local-first means here</h2>
        <p>Keepall stores the library in IndexedDB, a database built into the browser. Everything you save goes there, including collections, tags, and personal notes.</p>
        <p>Each browser, profile, and device has its own library. A library in Chrome on your laptop is separate from one in Safari on your phone. Nothing copies between them automatically.</p>
        <figure className="kb-figure">
          <Image src={libraryImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall library with images, notes, and links filed in collections and tags" />
          <figcaption>Everything in this library, including the images and files, is stored in the browser.</figcaption>
        </figure>
      </section>
      <section id="why">
        <h2>Why keep it on your device</h2>
        <ul>
          <li><strong>It works without a connection.</strong> Once the app is cached, you can browse, search, and edit your library offline. Saved articles, notes, documents, images, and local videos stay readable. See <Link href={path("/help/offline#available")}>what works offline</Link>.</li>
          <li><strong>No account to manage.</strong> There is no password to forget and no service to sign in to. Keepall is free.</li>
          <li><strong>Search runs on your device.</strong> Keepall searches titles, notes, tags, saved articles, and the contents of documents in the browser. Read text recognizes English text in screenshots without uploading the image.</li>
          <li><strong>Your copy is a file you hold.</strong> A backup is one file with all your items and media. You decide where it goes.</li>
        </ul>
      </section>
      <section id="tradeoffs">
        <h2>What you give up</h2>
        <p>A local library has real costs. It is better to know them before you build one.</p>
        <ul>
          <li><strong>No sync.</strong> Your library does not follow you to another device. A backup moves a copy once, but the two libraries change separately afterwards.</li>
          <li><strong>The browser can remove data.</strong> Clearing site data erases the library. On a phone, the browser can also remove it when storage runs low. Keepall asks the browser to protect its storage, but the browser decides.</li>
          <li><strong>No sharing.</strong> Keepall is a personal library. There are no shared collections or public pages.</li>
          <li><strong>One extension.</strong> Keepall Capture is a Chrome extension for computers. On a phone, you save inside the app.</li>
        </ul>
        <p>If you need the same library on several devices every day, a cloud service with sync will suit you better.</p>
      </section>
      <section id="internet">
        <h2>What still uses the internet</h2>
        <p>Local storage does not mean Keepall never goes online. Opening an original website needs a connection. Link previews and Save for offline send the link address to Keepall&apos;s server, which requests the public page. Those requests do not include your notes, tags, or collections.</p>
        <p>Without a saved preview image, a link&apos;s icon can load from Google&apos;s favicon service, which receives the link&apos;s hostname. Keepall also counts how the app is used with anonymous events that never include your titles, links, notes, or search terms. You can turn them off in <Link href="/settings#usage-stats-heading">Settings</Link>, under Share anonymous usage stats.</p>
        <p>The <Link href={path("/help/storage-and-backups#previews")}>storage guide</Link> lists each request, and the <Link href={path("/privacy")}>privacy page</Link> covers the rest.</p>
      </section>
      <section id="backup">
        <h2>Keep a backup</h2>
        <p>Because nobody else holds a copy, backups are your job. Keepall gives you two ways to make them.</p>
        <p>Export backup downloads a .keepall.zip file with your items, media, and Trash. Keep it somewhere outside the browser, such as another drive or a storage service. Backups are not encrypted, so store them where only you can read them.</p>
        <p>In a supported browser, folder backups save a new copy to a folder you choose. While Keepall is open, it saves changes about every 30 minutes and keeps the latest three copies.</p>
        <figure className="kb-figure kb-figure-reader">
          <Image src={backupImage} width={1152} height={1144} sizes="(max-width: 700px) calc(100vw - 64px), 620px" alt="Backup settings with Export backup, Import backup, and Choose backup folder for folder backups" />
          <figcaption>Export backup makes one file. Folder backups keep the latest three copies in a folder on this device.</figcaption>
        </figure>
        <p>To restore or move your library, choose Import backup in another browser, then Merge or Replace library. The <Link href={path("/help/storage-and-backups#restore")}>restore guide</Link> shows each step.</p>
      </section>
      <section id="start">
        <h2>Start a library</h2>
        <p>Open Keepall in the browser where you want to keep your library. To bring in what you already have, <Link href={path("/help/import#bookmarks")}>import your browser bookmarks</Link>.</p>
        <p>On a computer, add the <a href={CHROME_EXTENSION_URL}>Chrome extension</a> to save pages, images, and passages as you browse. The <Link href={path("/help/chrome-capture#install")}>extension guide</Link> covers setup. On a phone, <Link href={path("/help/install-keepall#choose")}>add Keepall to your Home Screen</Link> before you start saving.</p>
        <Link href="/" className="ka-button">Open your library</Link>
      </section>
    </>
  ),
};
