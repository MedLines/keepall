import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { version as pdfVersion } from "pdfjs-dist/package.json";
import { bridgePolicy, pagePolicy } from "./src/app/content-security-policy";
import { DESIGN_HOST, DESIGN_PAGES } from "./src/app/design-site";
import { ANALYTICS_PROXY_PATH } from "./src/domain/product-analytics";
import { SITE_LANGUAGE_PREFIXES, WEBSITE_ORIGIN, WEBSITE_ROUTES } from "./src/app/website-routes";

const pdfAssetPath = join(process.cwd(), "public", "pdfjs", pdfVersion);
const pdfPrecacheEntries = readdirSync(pdfAssetPath, { recursive: true, encoding: "utf8" })
  .filter(file => /\.(mjs|js|bcmap|pfb|ttf|wasm)$/.test(file) && !file.includes("quickjs"))
  .map(file => ({
    url: `/pdfjs/${pdfVersion}/${file.replaceAll("\\", "/")}`,
    revision: createHash("sha256").update(readFileSync(join(pdfAssetPath, file))).digest("hex"),
  }));

/** Client entries the offline library never opens: the design site, and the website's pages in every language. */
const ONLINE_ONLY_ENTRY = new RegExp(`^app/(\\(design\\)|\\(app\\)(${[...WEBSITE_ROUTES, ...SITE_LANGUAGE_PREFIXES].join("|")}))/`);

/** Names of the pictures website pages import. The library imports none: some reach its chunks through the Help guides, which it takes a link from. */
const WEBSITE_IMAGES = new Set(["blog", "help", "marketing"].flatMap((folder) => readdirSync(join(process.cwd(), "public", folder)).map((file) => parse(file).name)));

type EntryGroup = { name?: string | null; getParents(): EntryGroup[] };
type AssetChunk = { files: ReadonlySet<string>; auxiliaryFiles: ReadonlySet<string>; groupsIterable: Iterable<EntryGroup> };

/** Whether only online-only entries load this group, directly or through another group. Anything else, such as a worker, counts as the app's. */
function loadsOnlineOnly(group: EntryGroup, seen = new Set<EntryGroup>()): boolean {
  if (seen.has(group)) return true;
  seen.add(group);
  if (ONLINE_ONLY_ENTRY.test(group.name ?? "")) return true;
  const parents = group.getParents();
  return parents.length > 0 && parents.every((parent) => loadsOnlineOnly(parent, seen));
}

/**
 * Leaves the website's and the design site's own code, styles and images out of the offline download. For code and
 * styles it follows webpack's chunk graph, so a file the app also loads always stays in.
 */
function isOnlineOnlyAsset({ asset, compilation }: { asset: { name: string }; compilation: { chunks: Iterable<AssetChunk> } }): boolean {
  const image = /static\/media\/(.+)\.[0-9a-f]+\.webp$/.exec(asset.name)?.[1];
  if (image && WEBSITE_IMAGES.has(image)) return true;
  const owners = [...compilation.chunks].filter((chunk) => chunk.files.has(asset.name) || chunk.auxiliaryFiles.has(asset.name));
  return owners.length > 0 && owners.every((chunk) => [...chunk.groupsIterable].every((group) => loadsOnlineOnly(group)));
}

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // Registration is owned by SerwistProvider; keep inject from auto-reloading on "online".
  register: false,
  reloadOnOnline: false,
  exclude: [isOnlineOnlyAsset],
  additionalPrecacheEntries: [{ url: "/~offline", revision: "keepall-offline-1" }, ...pdfPrecacheEntries],
});

// The browser fetches only the catalogue of the language in use; the server bundles them all (src/i18n/catalogue-loader.ts).
const CATALOGUE_LOADER = "@/i18n/catalogue-loader";
const CLIENT_CATALOGUE_LOADER = "./src/i18n/catalogue-loader.client.ts";

/** The design site's own host; see rewrites() and src/app/design-site.ts. `has.value` is a regex, so the dots are escaped. */
const ON_DESIGN_HOST = { type: "host", value: DESIGN_HOST.replaceAll(".", "\\.") } as const;
/** The design site's page slugs, built or planned, which stay on the design host. */
const DESIGN_SLUG_LIST = DESIGN_PAGES.map((page) => page.slug).filter(Boolean);
const DESIGN_SLUGS = DESIGN_SLUG_LIST.join("|");

/** The design site's client entries: its root layout, frame and pages under src/app/(design). */
const DESIGN_CHUNK = /^app\/\(design\)\//;

type SplitChunk = { name?: string | null; canBeInitial(): boolean };
type ChunksOption = "all" | "async" | "initial" | ((chunk: SplitChunk) => boolean);

/** Whether webpack's own `chunks` option selects a chunk; left out, webpack splits async chunks only. */
function selects(option: ChunksOption | undefined, chunk: SplitChunk): boolean {
  if (typeof option === "function") return Boolean(option(chunk));
  if (option === "all") return true;
  if (option === "initial") return chunk.canBeInitial();
  return !chunk.canBeInitial();
}

/**
 * The design pages import the app's own parts. Left in webpack's chunk splitting, they change how the app's shared
 * chunks are cut, and app routes load more code, some of it twice; so design entries keep the modules they share
 * with the app to themselves, and the app's chunks are cut as if the design site weren't there. Returns a plugin
 * that fails the build when no chunk matched DESIGN_CHUNK, as it would if src/app/(design) were renamed.
 */
function keepDesignChunksApart(splitChunks: unknown) {
  if (!splitChunks || typeof splitChunks !== "object") throw new Error("keepDesignChunksApart: Next's client splitChunks options changed shape.");
  const options = splitChunks as { chunks?: ChunksOption; cacheGroups?: Record<string, unknown> };
  const inner = options.chunks;
  const isDesign = (chunk: SplitChunk) => DESIGN_CHUNK.test(chunk.name ?? "");
  options.chunks = (chunk: SplitChunk) => !isDesign(chunk) && selects(inner, chunk);
  // Design pages still share chunks among themselves, so moving between them doesn't download the same code again.
  options.cacheGroups = { ...options.cacheGroups, designShared: { chunks: isDesign, minChunks: 2, priority: -15, reuseExistingChunk: true } };
  return {
    apply(compiler: { hooks: { thisCompilation: { tap(name: string, run: (compilation: { chunks: Iterable<SplitChunk>; errors: Error[]; hooks: { afterOptimizeChunks: { tap(name: string, run: () => void): void } } }) => void): void } } }) {
      compiler.hooks.thisCompilation.tap("KeepDesignChunksApart", (compilation) => {
        compilation.hooks.afterOptimizeChunks.tap("KeepDesignChunksApart", () => {
          if (![...compilation.chunks].some(isDesign)) {
            compilation.errors.push(new Error(`keepDesignChunksApart: no client chunk matched ${DESIGN_CHUNK}; update it to the design site's route group.`));
          }
        });
      });
    },
  };
}

/** The proxy path without its leading slash, for path patterns. */
const ANALYTICS_PROXY_SEGMENT = ANALYTICS_PROXY_PATH.slice(1);

const nextConfig: NextConfig = {
  // Next 16.4 matches routes strictly: (app)/@viewer/[...catchAll] also matches the pages of (bridge) and (design), and
  // the build rejects those pages because (app) has no default.tsx for its children. This can go once the viewer's
  // catch-all no longer matches other groups' pages, or (app) has a default.tsx, and `pnpm build` passes without it.
  deprecated: { looseRouteMatching: true },
  serverExternalPackages: ["jsdom-reader"],
  // PostHog's API paths end in a slash (/e/, /flags/); Next's own redirect would strip it before the analytics
  // rewrite. Off here, and redirects() strips it again for every other path, so pages keep one URL.
  skipTrailingSlashRedirect: true,
  // Serwist adds webpack config; Next 16 Turbopack needs an explicit turbopack key
  // (even empty) so `next dev` does not abort.
  turbopack: {
    resolveAlias: { [CATALOGUE_LOADER]: { browser: CLIENT_CATALOGUE_LOADER } },
  },
  experimental: {
    useOffline: true,
    optimizePackageImports: ["@hugeicons/core-free-icons"],
  },
  webpack: (config, { dev, isServer, webpack }) => {
    if (!isServer) {
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(
        new RegExp(`^${CATALOGUE_LOADER}$`),
        join(process.cwd(), CLIENT_CATALOGUE_LOADER),
      ));
    }
    if (!dev && !isServer) config.plugins.push(keepDesignChunksApart(config.optimization?.splitChunks));
    if (!dev) {
      config.resolve ??= {};
      config.resolve.alias = {
        ...config.resolve.alias,
        agentation: false,
        "interface-kit/react": false,
        "interface-kit": false,
      };
    }
    return config;
  },
  async redirects() {
    // French, Arabic and Spanish website pages live under /fr/<page>, /ar/<page> and /es/<page>; /fr, /ar and /es themselves have no page.
    return [
      // Next's built-in trailing-slash redirect (/about/ → /about, 308), minus the analytics proxy path.
      { source: `/:path((?!${ANALYTICS_PROXY_SEGMENT}/).+)/`, destination: "/:path", permanent: true },
      { source: "/fr", destination: "/fr/about", permanent: false },
      { source: "/ar", destination: "/ar/about", permanent: false },
      { source: "/es", destination: "/es/about", permanent: false },
      // On the design host the site sits at the root, so its /design paths drop the prefix.
      { source: "/design", has: [ON_DESIGN_HOST], destination: "/", permanent: false },
      { source: "/design/:page*", has: [ON_DESIGN_HOST], destination: "/:page*", permanent: false },
      // Next matches paths case-insensitively; (?-i:…) makes a pattern exact. A slug typed in other
      // letter cases (/COLORS) goes to its lowercase page.
      ...DESIGN_SLUG_LIST.map((slug) => ({
        source: `/:page((?!(?-i:${slug})$)${slug})`,
        has: [ON_DESIGN_HOST],
        destination: `/${slug}`,
        permanent: false,
      })),
      // Anything else on the design host belongs to the product: send it to www with its path and query.
      // Kept on the design host: its pages, and Next's assets and files (/_next, /_vercel, anything with
      // an extension in its last segment, such as /favicon.ico or /icons/keepall-top.svg).
      {
        source: `/:path((?!_|(?-i:${DESIGN_SLUGS})$)(?!.*\\.[^/]*$).+)`,
        has: [ON_DESIGN_HOST],
        destination: `${WEBSITE_ORIGIN}/:path`,
        permanent: false,
      },
    ];
  },
  async rewrites() {
    // design.keepall.app serves the design site (src/app/(design)/design) from its root: / is /design and
    // /colors is /design/colors. Only that host matches, so www.keepall.app, keepall.app and the extension
    // bridge are untouched. beforeFiles, because / is also the library's page. The page pattern takes
    // lowercase slugs only, so /_next, /_vercel and files with an extension (favicon.ico) pass through.
    return {
      beforeFiles: [
        { source: "/", has: [ON_DESIGN_HOST], destination: "/design" },
        // beforeFiles rewrites chain, so the page pattern skips "design" itself: / → /design must stay there.
        { source: "/:page((?!design$)(?-i:[a-z][a-z0-9-]*))", has: [ON_DESIGN_HOST], destination: "/design/:page" },
      ],
      // Product analytics go through this site to PostHog EU (src/app/product-analytics.ts), so blockers that
      // block PostHog's domains don't drop them. Static assets come from PostHog's assets host.
      afterFiles: [
        { source: `${ANALYTICS_PROXY_PATH}/static/:path*`, destination: "https://eu-assets.i.posthog.com/static/:path*" },
        { source: `${ANALYTICS_PROXY_PATH}/array/:path*`, destination: "https://eu-assets.i.posthog.com/array/:path*" },
        { source: `${ANALYTICS_PROXY_PATH}/:path*`, destination: "https://eu.i.posthog.com/:path*" },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        // <html lang> is rendered as "en" and set per route by LANGUAGE_INIT_SCRIPT; this header
        // tells crawlers that do not run scripts what language the French, Arabic and Spanish pages are in.
        source: "/fr/:path*",
        headers: [{ key: "Content-Language", value: "fr" }],
      },
      {
        source: "/ar/:path*",
        headers: [{ key: "Content-Language", value: "ar" }],
      },
      {
        source: "/es/:path*",
        headers: [{ key: "Content-Language", value: "es" }],
      },
      {
        source: "/:path((?!extension-bridge).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "Content-Security-Policy", value: pagePolicy(process.env) },
        ],
      },
      {
        source: "/extension-bridge",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: bridgePolicy(process.env) },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'; connect-src 'self' https:",
          },
        ],
      },
    ];
  },
};

export default withSerwist(nextConfig);
