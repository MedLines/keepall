import { createRequire } from "node:module";
import { readFile, writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dependencyClosure, licenseProblems, noticesText, packageNotices } from "./licenses/notices.mjs";

const require = createRequire(import.meta.url);
// Next's pinned webpack bundle avoids adding a second build tool. Verify this
// entry point when upgrading Next; extension builds must not contain eval.
const { webpack } = require("next/dist/compiled/webpack/webpack");
const { minify, loadBindings } = require("next/dist/build/swc");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temporary = await mkdtemp(path.join(tmpdir(), "keepall-preview-"));
const check = process.argv.includes("--check");
try {
  const stats = await new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: "production", target: "web", devtool: false, context: root,
      entry: ["./src/extension/note-preview.js", "./src/extension/drawer-ui.tsx"],
      resolve: { extensions: [".tsx", ".ts", ".js"], alias: { "@": path.join(root, "src") } },
      module: { rules: [{ test: /\.tsx?$/, include: path.join(root, "src"), use: path.join(root, "scripts/extension-swc-loader.cjs") }] },
      // The drawer has no Next router; keep next/navigation and Next's server code out of the bundle.
      plugins: [new webpack.NormalModuleReplacementPlugin(/[\\/]route-pathname$/, path.join(root, "src/i18n/route-pathname.extension.ts"))],
      output: { path: temporary, filename: "note-preview.js" },
      optimization: { minimize: false, moduleIds: "deterministic", chunkIds: "deterministic" },
    });
    compiler.run((error, stats) => compiler.close(closeError => {
      if (error || closeError) reject(error || closeError);
      else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true })));
      else resolve(stats);
    }));
  });
  const modules = [...stats.compilation.modules];
  const packageDirectories = new Set();
  const pending = [...modules];
  while (pending.length) {
    const bundledModule = pending.pop();
    if (bundledModule.modules) pending.push(...bundledModule.modules);
    if (!bundledModule.resource?.includes("node_modules")) continue;
    // The drawer runs inside other websites without Next: Next's code there can throw (see route-pathname).
    if (bundledModule.resource.includes(`${path.sep}node_modules${path.sep}next${path.sep}`)) {
      throw new Error(`The extension bundle must not include Next.js code: ${bundledModule.resource}`);
    }
    let directory = path.dirname(bundledModule.resource);
    while (directory !== path.dirname(directory)) {
      try {
        const info = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
        if (info.name && info.version) { packageDirectories.add(directory); break; }
      } catch { /* not a package root */ }
      directory = path.dirname(directory);
    }
  }
  // Besides the note preview bundle, the package ships Tailwind's preflight in drawer-styles.js and Inter.
  for (const directory of dependencyClosure(root, ["tailwindcss", "@fontsource-variable/inter"])) packageDirectories.add(directory);
  const fontSource = path.join(root, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");
  if (!(await readFile(path.join(root, "extension/inter-latin-wght-normal.woff2"))).equals(await readFile(fontSource))) {
    throw new Error("extension/inter-latin-wght-normal.woff2 differs from @fontsource-variable/inter. Copy it from node_modules so THIRD_PARTY_NOTICES.txt names the right version.");
  }
  const notices = packageNotices([...packageDirectories]);
  const problems = licenseProblems(notices);
  if (problems.length) throw new Error(`Extension licences need review (scripts/licenses/notices.mjs):\n${problems.join("\n")}`);
  await loadBindings();
  const tailwind = require("@tailwindcss/postcss");
  const postcss = createRequire(require.resolve("@tailwindcss/postcss"))("postcss");
  const cssInput = await readFile(path.join(root, "src/app/globals.css"), "utf8") + "\n" + await readFile(path.join(root, "src/extension/drawer.css"), "utf8");
  const css = (await postcss([tailwind({ base: path.join(root, "src"), optimize: true })]).process(cssInput, { from: path.join(root, "src/app/globals.css"), map: false })).css;
  const outputs = {
    "drawer-styles.js": "globalThis.__keepallDrawerStyles = " + JSON.stringify(css) + ";\n",
    "note-preview.js": (await minify(await readFile(path.join(temporary, "note-preview.js"), "utf8"), { compress: true, mangle: true, module: "unknown", output: { comments: false } })).code,
    "THIRD_PARTY_NOTICES.txt": noticesText(notices, "Keepall Capture includes the following third-party software and fonts, each under its own licence."),
  };
  outputs["note-preview.js"] = "/*! Third-party licenses: THIRD_PARTY_NOTICES.txt */\n" + outputs["note-preview.js"];
  if (/\beval\s*\(|new Function\s*\(/.test(outputs["note-preview.js"])) throw new Error("Preview bundle contains dynamic code evaluation.");
  await mkdir(path.join(root, "extension"), { recursive: true });
  for (const [filename, content] of Object.entries(outputs)) {
    const target = path.join(root, "extension", filename);
    if (check) {
      if (await readFile(target, "utf8") !== content) throw new Error(`${filename} is stale. Run pnpm build:extension.`);
    } else await writeFile(target, content);
  }
  console.log(`Extension preview ${check ? "verified" : "built"} (${Object.keys(outputs).join(", ")}).`);
} finally { await rm(temporary, { recursive: true, force: true }); }
