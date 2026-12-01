// Third-party licence notices for the website's /licenses page and the extension's THIRD_PARTY_NOTICES.txt.
// Reads installed packages straight from node_modules (no licence tool): package.json for the name,
// version, licence id and link, and the package's own LICENSE and NOTICE files for the texts.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Licences a production dependency may carry without review: permissive, attribution-only. The last
 * row is the libraries tesseract.js-core links into its wasm (zlib, libpng, IJG libjpeg, libtiff and
 * Leptonica each have a licence of their own, all permissive).
 */
export const ALLOWED_LICENSES = new Set([
  "MIT", "MIT-0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "OFL-1.1", "0BSD", "CC0-1.0",
  "Unlicense", "Python-2.0", "BlueOak-1.0.0",
  "Zlib", "libpng-2.0", "IJG", "libtiff", "Leptonica",
]);

/**
 * Reviewed packages and assets whose licence is outside ALLOWED_LICENSES, each with the licence
 * expressions it may carry and why it may ship. `platform` marks packages installed on some platforms
 * only, which the licence test does not expect to find on every machine.
 */
export const LICENSE_EXCEPTIONS = [
  {
    match: /^@img\/sharp-libvips-/,
    licenses: ["LGPL-3.0-or-later"],
    platform: true,
    reason: "libvips, loaded by sharp on the server for image optimisation. It is a separate shared library that is never sent to browsers, and the package carries its source offer.",
  },
  {
    match: /^@img\/sharp-(win32-.+|wasm32)$/,
    licenses: ["Apache-2.0 AND LGPL-3.0-or-later", "Apache-2.0 AND LGPL-3.0-or-later AND MIT"],
    platform: true,
    reason: "sharp's Windows and WebAssembly builds, which bundle the same libvips library on the server.",
  },
  {
    match: /^caniuse-lite$/,
    licenses: ["CC-BY-4.0"],
    reason: "Browser support data that Next.js reads at build time to pick CSS and JavaScript targets. Attribution is the only condition and this page gives it.",
  },
  {
    match: /^Liberation fonts \(PDF\.js standard fonts\)$/,
    licenses: ["GPL-2.0-only WITH Font-exception-2.0"],
    reason: "Fallback fonts PDF.js loads to draw PDFs that do not embed their fonts. The licence's font exception keeps documents rendered with them free of the GPL, and the fonts ship unmodified.",
  },
];

/** Licence and notice file names a package keeps beside package.json. */
const LICENSE_FILE = /^(licen[cs]e|copying)([-._].*)?$/i;
const NOTICE_FILE = /^notice([-._].*)?$/i;

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const readText = (file) => readFileSync(file, "utf8").replace(/\r\n?/g, "\n").trim();

/** The directory of `name` as Node resolves it from `fromDirectory`, through pnpm's symlinks. */
function resolvePackage(fromDirectory, name) {
  for (let directory = fromDirectory; ; directory = path.dirname(directory)) {
    const candidate = path.join(directory, "node_modules", name);
    if (existsSync(path.join(candidate, "package.json"))) return realpathSync(candidate);
    if (directory === path.dirname(directory)) return null;
  }
}

/**
 * Every package installed for the given package names and their `dependencies` and installed
 * `optionalDependencies`, transitively. Peer dependencies are left out: the package that provides one
 * appears through its own dependent. Returns real directories, each once.
 */
export function dependencyClosure(root, names) {
  const seen = new Set();
  const pending = names.map((name) => [root, name]);
  while (pending.length) {
    const [from, name] = pending.pop();
    const directory = resolvePackage(from, name);
    if (!directory) throw new Error(`${name} is not installed (needed from ${path.relative(root, from) || "the project"}). Run pnpm install.`);
    if (seen.has(directory)) continue;
    seen.add(directory);
    const info = readJson(path.join(directory, "package.json"));
    for (const dependency of Object.keys(info.dependencies ?? {})) pending.push([directory, dependency]);
    for (const dependency of Object.keys(info.optionalDependencies ?? {})) {
      // Optional dependencies for other platforms (sharp's @img/*, for one) are simply not installed.
      if (resolvePackage(directory, dependency)) pending.push([directory, dependency]);
    }
  }
  return [...seen];
}

/** The production dependencies of the project, transitively. */
export function productionPackageDirectories(root) {
  const { dependencies = {} } = readJson(path.join(root, "package.json"));
  return dependencyClosure(root, Object.keys(dependencies));
}

/** A package.json licence field as one SPDX expression. */
function licenseOf(info) {
  if (typeof info.license === "string") return info.license;
  if (info.license?.type) return info.license.type;
  if (Array.isArray(info.licenses)) return info.licenses.map((entry) => entry.type ?? entry).join(" OR ");
  return "UNKNOWN";
}

/** A browsable URL for a package: its homepage, else its repository. */
function linkOf(info) {
  if (typeof info.homepage === "string" && /^https?:/.test(info.homepage)) return info.homepage;
  const repository = typeof info.repository === "string" ? info.repository : info.repository?.url;
  if (!repository) return `https://www.npmjs.com/package/${info.name}`;
  const shorthand = /^(?:github:)?([\w.-]+\/[\w.-]+)$/.exec(repository);
  if (shorthand) return `https://github.com/${shorthand[1]}`;
  return repository.replace(/^git\+/, "").replace(/^git@([^:]+):/, "https://$1/").replace(/^git:\/\//, "https://").replace(/^ssh:\/\/git@/, "https://").replace(/\.git$/, "");
}

/** The texts of the files in `directory` whose names match `pattern`, joined. */
function filesText(directory, pattern) {
  const files = readdirSync(directory).filter((file) => pattern.test(file)).sort();
  const texts = files.map((file) => readText(path.join(directory, file))).filter(Boolean);
  return texts.length ? texts.join("\n\n") : null;
}

const personName = (person) => typeof person === "string" ? person.replace(/\s*[<(].*$/, "") : person?.name;

/** The package.json author and contributors, for a copyright line. */
function holders(info) {
  const names = [info.author, ...(info.contributors ?? [])].map(personName).filter(Boolean);
  return names.length ? [...new Set(names)].join(", ") : `the ${info.name} authors`;
}

const textFile = (file) => readText(path.join(path.dirname(fileURLToPath(import.meta.url)), "texts", file));
/** The licence files of an installed package, reached by resolving `chain` one package at a time from the project. */
function installedLicense(...chain) {
  const directory = chain.reduce((from, name) => from && resolvePackage(from, name), process.cwd());
  return directory && filesText(directory, LICENSE_FILE);
}

/**
 * Packages whose npm tarball ships no licence file, and where their text comes from instead. Texts in
 * ./texts were copied unchanged from the upstream repository named beside each. Add one only the same way.
 */
const LICENSE_TEXT_SOURCES = [
  // Next.js publishes these from its monorepo, under next's own LICENSE.
  [/^@next\//, () => installedLicense("next")],
  // The platform binaries of @napi-rs/canvas (an optional dependency of pdfjs-dist), from its repository.
  [/^@napi-rs\/canvas-/, () => installedLicense("pdfjs-dist", "@napi-rs/canvas")],
  // github.com/lddubeau/saxes at v6.0.0: saxes' ISC licence, then the ISC licence of sax it was forked from.
  [/^saxes$/, () => textFile("saxes.txt")],
  // github.com/schummar/schummar-translate, the monorepo @schummar/icu-type-parser is published from.
  [/^@schummar\/icu-type-parser$/, () => textFile("schummar-translate.txt")],
  // github.com/jsdom/tr46 (LICENSE.md; the 0.0.3 tag predates it, the holder is the same).
  [/^tr46$/, () => textFile("tr46.txt")],
  // client-only has no repository; its only publisher on npm is Sebastian Markbåge.
  [/^client-only$/, () => mitText("Copyright (c) Sebastian Markbåge")],
  // Declared MIT by its packager, with no file anywhere; the model data inside is credited under Apache-2.0.
  [/^@tesseract\.js-data\/eng$/, (info) => mitText(`Copyright (c) ${holders(info)}`)],
];

/** Notes shown beside an entry, in English like the licence texts. */
const ENTRY_NOTES = {
  "@tesseract.js-data/eng": "The package is declared MIT by its packager. The English model it carries comes from tesseract-ocr/tessdata_best and is credited under Apache-2.0 as “Tesseract English model (tessdata_best)”.",
};

/**
 * sharp's packages that contain libvips: the package's own licensing table (README), then the LGPL it
 * names, which incorporates the GPL. Appended to the package's own LICENSE, if it has one.
 */
const LIBVIPS_PACKAGE = /^@img\/sharp-(libvips-.+|win32-.+|wasm32)$/;

function libvipsText(directory) {
  const readme = path.join(directory, "README.md");
  const table = existsSync(readme) ? /## Licensing[\s\S]*/.exec(readText(readme))?.[0] : null;
  return [table, textFile("LGPL-3.0.txt"), textFile("GPL-3.0.txt")].filter(Boolean).join("\n\n");
}

function mitText(copyright) {
  return `MIT License\n\n${copyright}\n\n${MIT_BODY}`;
}

/** One notice: name, version, licence id, link, the licence text and the NOTICE text if any. */
export function packageNotice(directory) {
  const info = readJson(path.join(directory, "package.json"));
  const source = LICENSE_TEXT_SOURCES.find(([pattern]) => pattern.test(info.name))?.[1];
  const texts = [filesText(directory, LICENSE_FILE) ?? source?.(info) ?? null];
  if (LIBVIPS_PACKAGE.test(info.name)) texts.push(libvipsText(directory));
  return {
    name: info.name,
    version: info.version,
    license: licenseOf(info),
    url: linkOf(info),
    licenseText: texts.filter(Boolean).join("\n\n") || null,
    noticeText: filesText(directory, NOTICE_FILE),
    note: ENTRY_NOTES[info.name] ?? null,
  };
}

const byName = (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, undefined, { numeric: true });

/** Notices for package directories, sorted by name, each name@version once. */
export function packageNotices(directories) {
  const notices = new Map();
  for (const directory of directories) {
    const notice = packageNotice(directory);
    notices.set(`${notice.name}@${notice.version}`, notice);
  }
  return [...notices.values()].sort(byName);
}

/**
 * Code and files the website serves that are copied out of packages or compiled into them, credited to
 * their upstream projects because the package's own licence does not cover them: the files
 * scripts/prepare-pdf-assets.mjs and prepare-ocr-assets.mjs copy into public/, the libraries
 * tesseract.js-core links into its wasm (submodules of naptha/tesseract.js-core v7.0.0), core-js inlined
 * in Next's polyfills and the PDF.js legacy build, and the React build Next.js serves to the App Router.
 */
export function vendoredAssetNotices(root) {
  const pdfjs = resolvePackage(root, "pdfjs-dist");
  const pdfjsVersion = readJson(path.join(pdfjs, "package.json")).version;
  const next = resolvePackage(root, "next");
  const tesseract = resolvePackage(root, "tesseract.js");
  const core = resolvePackage(tesseract, "tesseract.js-core");
  const pdf = (folder, file) => readText(path.join(pdfjs, folder, file));
  const asset = (name, license, url, licenseText, { version = null, note = null } = {}) => ({ name, version, license, url, licenseText, noticeText: null, note });
  const ijg = "This software is based in part on the work of the Independent JPEG Group.";
  const reactVersion = /\bversion = "([^"]+)"/.exec(readFileSync(path.join(next, "dist/compiled/react/cjs/react.production.js"), "utf8"))?.[1] ?? null;
  const builtInReact = ["react", "react-dom", "react-server-dom-webpack", "scheduler"]
    .filter((name) => existsSync(path.join(next, "dist/compiled", name, "LICENSE")))
    .map((name) => asset(`${name} (built into Next.js)`, "MIT", "https://github.com/facebook/react", readText(path.join(next, "dist/compiled", name, "LICENSE")), {
      version: name === "scheduler" ? null : reactVersion,
      note: "Next.js serves its own React build to App Router pages, rather than the react package listed above.",
    }));
  return [
    asset("Adobe CMaps (PDF.js cmaps)", "BSD-3-Clause", "https://github.com/adobe-type-tools/cmap-resources", pdf("cmaps", "LICENSE")),
    asset("Foxit fonts (PDF.js standard fonts)", "BSD-3-Clause", "https://pdfium.googlesource.com/pdfium/", pdf("standard_fonts", "LICENSE_FOXIT")),
    asset("Liberation fonts (PDF.js standard fonts)", "GPL-2.0-only WITH Font-exception-2.0", "https://github.com/liberationfonts/liberation-fonts", pdf("standard_fonts", "LICENSE_LIBERATION")),
    asset("JBIG2 decoder from PDFium (PDF.js wasm)", "BSD-3-Clause", "https://pdfium.googlesource.com/pdfium/", `${pdf("wasm", "LICENSE_JBIG2")}\n\n${pdf("wasm", "LICENSE_PDFJS_JBIG2")}`),
    asset("OpenJPEG (PDF.js wasm)", "BSD-2-Clause", "https://github.com/uclouvain/openjpeg", `${pdf("wasm", "LICENSE_OPENJPEG")}\n\n${pdf("wasm", "LICENSE_PDFJS_OPENJPEG")}`),
    asset("qcms (PDF.js wasm)", "MIT", "https://github.com/FirefoxGraphics/qcms", `${pdf("wasm", "LICENSE_QCMS")}\n\n${pdf("wasm", "LICENSE_PDFJS_QCMS")}`),
    asset("QuickJS (PDF.js wasm)", "MIT", "https://bellard.org/quickjs/", mitText("Copyright (c) 2017-2021 Fabrice Bellard\nCopyright (c) 2017-2021 Charlie Gordon")),
    asset(`PDF.js ${pdfjsVersion} colour profile`, "CC0-1.0", "https://github.com/mozilla/pdf.js", pdf("iccs", "LICENSE")),
    asset("core-js (in the PDF.js legacy build)", "MIT", "https://github.com/zloirock/core-js", textFile("core-js-3.50.0.txt"), { version: "3.50.0" }),
    asset("core-js (in Next.js polyfills for older browsers)", "MIT", "https://github.com/zloirock/core-js", textFile("core-js-3.38.1.txt"), { version: "3.38.1" }),
    ...builtInReact,
    asset("Tesseract English model (tessdata_best)", "Apache-2.0", "https://github.com/tesseract-ocr/tessdata_best", readText(path.join(core, "LICENSE"))),
    asset("Leptonica (in the Tesseract wasm)", "Leptonica", "https://github.com/DanBloomberg/leptonica", textFile("leptonica.txt")),
    asset("libjpeg (in the Tesseract wasm)", "IJG", "https://ijg.org/", `${ijg}\n\n${textFile("libjpeg-9a.txt")}`, { version: "9a", note: ijg }),
    asset("libpng (in the Tesseract wasm)", "libpng-2.0", "https://github.com/pnggroup/libpng", textFile("libpng-1.6.38.txt"), { version: "1.6.38" }),
    asset("libtiff (in the Tesseract wasm)", "libtiff", "https://gitlab.com/libtiff/libtiff", textFile("libtiff.txt")),
    asset("zlib (in the Tesseract wasm)", "Zlib", "https://zlib.net/", textFile("zlib-1.2.12.txt"), { version: "1.2.12" }),
    asset("giflib (in the Tesseract wasm)", "MIT", "https://giflib.sourceforge.net/", textFile("giflib.txt")),
    asset("libwebp (in the Tesseract wasm)", "BSD-3-Clause", "https://github.com/webmproject/libwebp", textFile("libwebp.txt")),
  ];
}

/** Build tools whose output ships inside the site's and the extension's CSS: Tailwind's preflight. */
const SHIPPED_BUILD_OUTPUT = ["tailwindcss"];

/** Everything the website's /licenses page lists: production packages, shipped build output, vendored assets. */
export function websiteNotices(root = process.cwd()) {
  const directories = [...productionPackageDirectories(root), ...dependencyClosure(root, SHIPPED_BUILD_OUTPUT)];
  return { packages: packageNotices(directories), assets: vendoredAssetNotices(root) };
}

/**
 * Notices with each distinct licence and NOTICE text stored once, for the /licenses page data: `texts`
 * holds the bodies, and each entry's `licenseText` and `noticeText` are indexes into it.
 */
export function withSharedTexts({ packages, assets }) {
  const texts = [];
  const indexes = new Map();
  const indexOf = (text) => {
    if (text == null) return null;
    if (!indexes.has(text)) indexes.set(text, texts.push(text) - 1);
    return indexes.get(text);
  };
  const share = (notice) => ({ ...notice, licenseText: indexOf(notice.licenseText), noticeText: indexOf(notice.noticeText) });
  return { texts, packages: packages.map(share), assets: assets.map(share) };
}

/** The SPDX ids an expression offers: "(MIT OR CC0-1.0)" → [["MIT"], ["CC0-1.0"]] (alternatives of conjunctions). */
function licenseAlternatives(expression) {
  return expression.replace(/[()]/g, "").split(/\s+OR\s+/).map((part) => part.split(/\s+AND\s+/).map((id) => id.trim()));
}

/** Whether every licence in one alternative of `expression` is allowed. */
export function isAllowedLicense(expression) {
  return licenseAlternatives(expression).some((ids) => ids.every((id) => ALLOWED_LICENSES.has(id)));
}

/** The reviewed exception covering a package or asset name, if any. */
export const exceptionFor = (name) => LICENSE_EXCEPTIONS.find(({ match }) => match.test(name));

/**
 * What stops a notice from shipping: no licence text, or a licence outside ALLOWED_LICENSES that
 * LICENSE_EXCEPTIONS does not cover. Empty when everything fits.
 */
export function licenseProblems(notices) {
  const problems = [];
  for (const notice of notices) {
    const label = notice.version ? `${notice.name}@${notice.version}` : notice.name;
    if (!notice.licenseText) problems.push(`${label} has no licence text`);
    if (isAllowedLicense(notice.license)) continue;
    const exception = exceptionFor(notice.name);
    if (!exception) problems.push(`${label} is ${notice.license}, outside the allowed licences`);
    else if (!exception.licenses.includes(notice.license)) problems.push(`${label} is now ${notice.license}; its exception covers ${exception.licenses.join(", ")}`);
  }
  return problems;
}

/** Notices as one plain-text file, for the extension package. */
export function noticesText(notices, heading) {
  const rule = "-".repeat(80);
  const blocks = notices.map((notice) => [
    notice.version ? `${notice.name} ${notice.version}` : notice.name,
    `License: ${notice.license}`,
    notice.url,
    ...(notice.note ? ["", notice.note] : []),
    "",
    notice.licenseText,
    ...(notice.noticeText ? ["", "NOTICE:", "", notice.noticeText] : []),
  ].join("\n"));
  return `${heading}\n\n${rule}\n\n${blocks.join(`\n\n${rule}\n\n`)}\n`;
}

const MIT_BODY = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

