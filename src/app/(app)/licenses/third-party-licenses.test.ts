import { expect, test } from "vitest";
import { LICENSE_EXCEPTIONS, exceptionFor, isAllowedLicense, licenseProblems, websiteNotices, withSharedTexts } from "../../../../scripts/licenses/notices.mjs";

const { packages, assets } = websiteNotices(process.cwd());
const notices = [...packages, ...assets];
const named = (name: string) => notices.find((notice) => notice.name === name);

test("every production dependency and shipped component has its licence text and an allowed or reviewed licence", () => {
  expect(licenseProblems(notices)).toEqual([]);
});

test("each licence exception still matches something that ships", () => {
  for (const exception of LICENSE_EXCEPTIONS) {
    // sharp's libvips, Windows and wasm packages install on some platforms only.
    if (exception.platform) continue;
    expect(notices.some(({ name }) => exception.match.test(name)), String(exception.match)).toBe(true);
  }
});

test("exceptions match sharp's packages on every platform, in the licence forms they declare", () => {
  expect(licenseProblems([
    { name: "@img/sharp-libvips-darwin-arm64", version: "1.0.0", license: "LGPL-3.0-or-later", licenseText: "text" },
    { name: "@img/sharp-win32-x64", version: "1.0.0", license: "Apache-2.0 AND LGPL-3.0-or-later", licenseText: "text" },
    { name: "@img/sharp-wasm32", version: "1.0.0", license: "Apache-2.0 AND LGPL-3.0-or-later AND MIT", licenseText: "text" },
  ])).toEqual([]);
  expect(exceptionFor("@img/sharp-linux-x64")).toBeUndefined();
  expect(licenseProblems([{ name: "@img/sharp-win32-x64", version: "1.0.0", license: "GPL-3.0-only", licenseText: "text" }])).toHaveLength(1);
});

test("lists the served fonts, the components copied or compiled into packages, and Next's own React", () => {
  expect(named("@fontsource-variable/inter")).toMatchObject({ license: "OFL-1.1" });
  expect(packages.map(({ name }) => name)).toEqual(expect.arrayContaining(["pdfjs-dist", "tesseract.js", "tesseract.js-core", "@hugeicons/core-free-icons"]));
  expect(named("Liberation fonts (PDF.js standard fonts)")).toMatchObject({ license: "GPL-2.0-only WITH Font-exception-2.0" });
  for (const library of ["Leptonica", "libjpeg", "libpng", "libtiff", "zlib"]) {
    expect(named(`${library} (in the Tesseract wasm)`)?.licenseText, library).toBeTruthy();
  }
  expect(named("libjpeg (in the Tesseract wasm)")?.licenseText).toContain("This software is based in part on the work of the Independent JPEG Group");
  expect(assets.filter(({ name }) => name.startsWith("core-js")).map(({ version }) => version)).toEqual(["3.50.0", "3.38.1"]);
  expect(named("react (built into Next.js)")?.version).toMatch(/^19\./);
});

test("uses upstream licence texts for packages that omit their file", () => {
  expect(named("saxes")?.licenseText).toContain("Isaac Z. Schlueter");
  expect(named("tr46")?.licenseText).toContain("Sebastian Mayr");
  expect(named("@schummar/icu-type-parser")?.licenseText).toContain("Marco Schumacher");
  expect(named("@tesseract.js-data/eng")?.note).toContain("Apache-2.0");
});

test("keeps Apache NOTICE files", () => {
  expect(named("dexie")?.noticeText).toBeTruthy();
});

test("stores each distinct text once in the page data", () => {
  const shared = withSharedTexts({ packages, assets });
  expect(new Set(shared.texts).size).toBe(shared.texts.length);
  const entry = shared.packages.find(({ name }: { name: string }) => name === "dexie");
  expect(shared.texts[entry!.licenseText!]).toBe(named("dexie")?.licenseText);
  expect(shared.texts[entry!.noticeText!]).toBe(named("dexie")?.noticeText);
});

test("reads SPDX expressions", () => {
  expect(isAllowedLicense("(MIT OR CC0-1.0)")).toBe(true);
  expect(isAllowedLicense("MIT AND GPL-3.0-only")).toBe(false);
  expect(isAllowedLicense("GPL-3.0-only OR Apache-2.0")).toBe(true);
  expect(isAllowedLicense("GPL-2.0-only WITH Font-exception-2.0")).toBe(false);
  expect(isAllowedLicense("SEE LICENSE IN LICENSE.md")).toBe(false);
});
