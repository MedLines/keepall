import { expect, test } from "vitest";
import { LICENSE_EXCEPTIONS, isAllowedLicense, licenseProblems, websiteNotices } from "../../../../scripts/licenses/notices.mjs";

const { packages, assets } = websiteNotices(process.cwd());
const notices = [...packages, ...assets];

test("every production dependency and vendored asset has its licence text and an allowed or reviewed licence", () => {
  expect(licenseProblems(notices)).toEqual([]);
});

test("each licence exception still matches something that ships", () => {
  const names = new Set(notices.map(({ name }) => name));
  // The macOS libvips binary installs only on macOS; the Linux one only on Linux.
  const platformOnly = new Set(["@img/sharp-libvips-linux-x64", "@img/sharp-libvips-darwin-arm64"]);
  for (const name of Object.keys(LICENSE_EXCEPTIONS)) {
    if (!platformOnly.has(name)) expect(names, name).toContain(name);
  }
});

test("lists the served fonts and the files copied into public/", () => {
  expect(packages.find(({ name }) => name === "@fontsource-variable/inter")).toMatchObject({ license: "OFL-1.1" });
  expect(packages.map(({ name }) => name)).toEqual(expect.arrayContaining(["pdfjs-dist", "tesseract.js", "tesseract.js-core", "@hugeicons/core-free-icons"]));
  expect(assets.map(({ name }) => name)).toEqual(expect.arrayContaining(["Liberation fonts (PDF.js standard fonts)", "Tesseract English model (tessdata_best)"]));
});

test("keeps Apache NOTICE files", () => {
  expect(packages.find(({ name }) => name === "dexie")?.noticeText).toBeTruthy();
});

test("reads SPDX expressions", () => {
  expect(isAllowedLicense("(MIT OR CC0-1.0)")).toBe(true);
  expect(isAllowedLicense("MIT AND GPL-3.0-only")).toBe(false);
  expect(isAllowedLicense("GPL-3.0-only OR Apache-2.0")).toBe(true);
  expect(isAllowedLicense("SEE LICENSE IN LICENSE.md")).toBe(false);
});
