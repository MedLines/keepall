// Third-party licence notices for the website's /licenses page and the extension's THIRD_PARTY_NOTICES.txt.
// Reads installed packages straight from node_modules (no licence tool): package.json for the name,
// version, licence id and link, and the package's own LICENSE and NOTICE files for the texts.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Licences a production dependency may carry without review: permissive, attribution-only. */
export const ALLOWED_LICENSES = new Set([
  "MIT", "MIT-0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "OFL-1.1", "0BSD", "CC0-1.0",
  "Unlicense", "Python-2.0", "BlueOak-1.0.0",
]);

/**
 * Reviewed packages and assets whose licence is outside ALLOWED_LICENSES, each with why it may ship.
 * The licence test fails when one of these stops matching what is installed, so the list stays current.
 */
export const LICENSE_EXCEPTIONS = {
  "@img/sharp-libvips-linux-x64": {
    license: "LGPL-3.0-or-later",
    reason: "libvips, loaded by sharp on the server for image optimisation. It is a separate shared library that is never sent to browsers, and the package carries its source offer.",
  },
  "@img/sharp-libvips-darwin-arm64": {
    license: "LGPL-3.0-or-later",
    reason: "The macOS build of the same libvips shared library, installed on development machines only.",
  },
  "caniuse-lite": {
    license: "CC-BY-4.0",
    reason: "Browser support data that Next.js reads at build time to pick CSS and JavaScript targets. Attribution is the only condition and this page gives it.",
  },
  "Liberation fonts (PDF.js standard fonts)": {
    license: "GPL-2.0-with-font-exception",
    reason: "Fallback fonts PDF.js loads to draw PDFs that do not embed their fonts. The licence's font exception keeps documents rendered with them free of the GPL, and the fonts ship unmodified.",
  },
};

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
 * Packages whose npm tarball ships no licence file, and where their text comes from instead. Each was
 * checked against its repository; add one only the same way.
 */
const LICENSE_TEXT_SOURCES = [
  // Next.js publishes these from its monorepo, under next's own LICENSE.
  [/^@next\//, () => installedLicense("next")],
  // The platform binaries of @napi-rs/canvas (an optional dependency of pdfjs-dist), from its repository.
  [/^@napi-rs\/canvas-/, () => installedLicense("pdfjs-dist", "@napi-rs/canvas")],
  // libvips binaries: the package's own licensing table, then the LGPL it names, which incorporates the GPL.
  [/^@img\/sharp-libvips-/, (_info, directory) => [
    readText(path.join(directory, "README.md")).replace(/^[\s\S]*?(## Licensing)/, "$1"),
    textFile("LGPL-3.0.txt"),
    textFile("GPL-3.0.txt"),
  ].join("\n\n")],
  // MIT and ISC packages whose repositories hold no licence file either: the licence with the package's author.
  [/^(@tesseract\.js-data\/eng|@schummar\/icu-type-parser|client-only|tr46)$/, (info) => licenseOf(info) === "MIT" ? mitText(`Copyright (c) ${holders(info)}`) : null],
  [/^saxes$/, (info) => licenseOf(info) === "ISC" ? iscText(`Copyright (c) ${holders(info)}`) : null],
];

function mitText(copyright) {
  return `MIT License\n\n${copyright}\n\n${MIT_BODY}`;
}

function iscText(copyright) {
  return `ISC License\n\n${copyright}\n\n${ISC_BODY}`;
}

/** One notice: name, version, licence id, link, the licence text and the NOTICE text if any. */
export function packageNotice(directory) {
  const info = readJson(path.join(directory, "package.json"));
  const source = LICENSE_TEXT_SOURCES.find(([pattern]) => pattern.test(info.name))?.[1];
  return {
    name: info.name,
    version: info.version,
    license: licenseOf(info),
    url: linkOf(info),
    licenseText: filesText(directory, LICENSE_FILE) ?? source?.(info, directory) ?? null,
    noticeText: filesText(directory, NOTICE_FILE),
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
 * Files the website serves that are copied out of packages rather than bundled (see
 * scripts/prepare-pdf-assets.mjs and prepare-ocr-assets.mjs), credited to their upstream projects
 * because the package's own licence does not cover them.
 */
export function vendoredAssetNotices(root) {
  const pdfjs = resolvePackage(root, "pdfjs-dist");
  const pdfjsVersion = readJson(path.join(pdfjs, "package.json")).version;
  const tesseract = resolvePackage(root, "tesseract.js");
  const core = resolvePackage(tesseract, "tesseract.js-core");
  const pdf = (folder, file) => readText(path.join(pdfjs, folder, file));
  const asset = (name, license, url, licenseText) => ({ name, version: null, license, url, licenseText, noticeText: null });
  return [
    asset("Adobe CMaps (PDF.js cmaps)", "BSD-3-Clause", "https://github.com/adobe-type-tools/cmap-resources", pdf("cmaps", "LICENSE")),
    asset("Foxit fonts (PDF.js standard fonts)", "BSD-3-Clause", "https://pdfium.googlesource.com/pdfium/", pdf("standard_fonts", "LICENSE_FOXIT")),
    asset("Liberation fonts (PDF.js standard fonts)", "GPL-2.0-with-font-exception", "https://github.com/liberationfonts/liberation-fonts", pdf("standard_fonts", "LICENSE_LIBERATION")),
    asset("JBIG2 decoder from PDFium (PDF.js wasm)", "BSD-3-Clause", "https://pdfium.googlesource.com/pdfium/", `${pdf("wasm", "LICENSE_JBIG2")}\n\n${pdf("wasm", "LICENSE_PDFJS_JBIG2")}`),
    asset("OpenJPEG (PDF.js wasm)", "BSD-2-Clause", "https://github.com/uclouvain/openjpeg", `${pdf("wasm", "LICENSE_OPENJPEG")}\n\n${pdf("wasm", "LICENSE_PDFJS_OPENJPEG")}`),
    asset("qcms (PDF.js wasm)", "MIT", "https://github.com/FirefoxGraphics/qcms", `${pdf("wasm", "LICENSE_QCMS")}\n\n${pdf("wasm", "LICENSE_PDFJS_QCMS")}`),
    asset("QuickJS (PDF.js wasm)", "MIT", "https://bellard.org/quickjs/", mitText("Copyright (c) 2017-2021 Fabrice Bellard\nCopyright (c) 2017-2021 Charlie Gordon")),
    asset(`PDF.js ${pdfjsVersion} colour profile`, "CC0-1.0", "https://github.com/mozilla/pdf.js", pdf("iccs", "LICENSE")),
    asset("Tesseract English model (tessdata_best)", "Apache-2.0", "https://github.com/tesseract-ocr/tessdata_best", readText(path.join(core, "LICENSE"))),
  ];
}

/** Build tools whose output ships inside the site's and the extension's CSS: Tailwind's preflight. */
const SHIPPED_BUILD_OUTPUT = ["tailwindcss"];

/** Everything the website's /licenses page lists: production packages, shipped build output, vendored assets. */
export function websiteNotices(root = process.cwd()) {
  const directories = [...productionPackageDirectories(root), ...dependencyClosure(root, SHIPPED_BUILD_OUTPUT)];
  return { packages: packageNotices(directories), assets: vendoredAssetNotices(root) };
}

/** The SPDX ids an expression offers: "(MIT OR CC0-1.0)" → [["MIT"], ["CC0-1.0"]] (alternatives of conjunctions). */
function licenseAlternatives(expression) {
  return expression.replace(/[()]/g, "").split(/\s+OR\s+/).map((part) => part.split(/\s+AND\s+/).map((id) => id.trim()));
}

/** Whether every licence in one alternative of `expression` is allowed. */
export function isAllowedLicense(expression) {
  return licenseAlternatives(expression).some((ids) => ids.every((id) => ALLOWED_LICENSES.has(id)));
}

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
    const exception = LICENSE_EXCEPTIONS[notice.name];
    if (!exception) problems.push(`${label} is ${notice.license}, outside the allowed licences`);
    else if (exception.license !== notice.license) problems.push(`${label} is now ${notice.license}; its exception covers ${exception.license}`);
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

const ISC_BODY = `Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.`;
