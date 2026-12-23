/**
 * The content security policies next.config.ts sends with every page.
 *
 * Inline scripts are allowed. Pages are static, and Next writes each page's data into it as inline scripts that
 * differ per page and per build, so a fixed header can't list their hashes. Nonces would need every page rendered
 * on request, which ends static pages and the offline library.
 *
 * What the policy stops: scripts, workers, styles and plugins from other sites, eval in production, fetch,
 * WebSocket and beacon requests to anywhere but Keepall and its relay, forms sent elsewhere, and other sites
 * framing Keepall.
 *
 * What it doesn't stop: an inline script injected into the page still runs and can read the library. It could also
 * put data in the address of an image or of a page it opens: images load from any site, because a saved link shows
 * its own site's icon. Escaping what Keepall renders stays the main defence.
 */

/** Keepall Capture's IDs, the only pages that may frame /extension-bridge: the Chrome Web Store build and the unpacked one. */
const EXTENSION_ORIGINS = ["chrome-extension://flmcadkppebdjebeiiellmeldfbckppo", "chrome-extension://ehloefgfecmfjbncknaoleakbnjhkpea"];

const LOOPBACK_HOSTS = ["localhost", "127.0.0.1"];
const loopback = (scheme: "http" | "ws") => LOOPBACK_HOSTS.map((host) => `${scheme}://${host}:*`);

type Environment = Record<string, string | undefined>;

/**
 * Where agents' WebSockets may connect. A build with a relay allows that relay alone, so pairings made with another
 * relay address stop connecting. A build without one uses a relay on this computer (see agentRelayUrl), except on
 * Vercel, where agent access is off.
 */
function relaySources(env: Environment): string[] {
  const relay = env.NEXT_PUBLIC_KEEPALL_RELAY_URL;
  if (!relay) return env.VERCEL ? [] : loopback("ws");
  const { protocol, host } = new URL(relay);
  return [`${protocol === "http:" || protocol === "ws:" ? "ws" : "wss"}://${host}`];
}

function policy(frameAncestors: string[], env: Environment): string {
  const development = env.NODE_ENV === "development";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // 'wasm-unsafe-eval' runs WebAssembly for text recognition and PDF images. It doesn't allow eval.
    "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    // Favicons come from the saved link's own site; every other picture is Keepall's or a local file.
    "img-src": ["'self'", "blob:", "data:", "https:", "http:"],
    "media-src": ["'self'", "blob:"],
    "font-src": ["'self'", "data:"],
    // blob: and data: read local files and PDF pages back into memory; neither leaves the browser.
    "connect-src": ["'self'", "blob:", "data:", ...relaySources(env)],
    "worker-src": ["'self'", "blob:"],
    // A PDF an agent sent opens in the browser's own viewer before it's saved.
    "frame-src": ["blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": frameAncestors,
  };
  const allow = (additions: Record<string, string[]>) => {
    for (const [directive, sources] of Object.entries(additions)) directives[directive].push(...sources);
  };
  if (development) {
    // React and Turbopack evaluate code in development. Vercel Analytics loads its debug script from its own host.
    // Agentation and hot reload talk to servers on this computer.
    allow({
      "script-src": ["'unsafe-eval'", "https://va.vercel-scripts.com"],
      "connect-src": [...loopback("http"), ...loopback("ws")],
    });
    if (env.NEXT_PUBLIC_AGENTATION_ENDPOINT) allow({ "connect-src": [new URL(env.NEXT_PUBLIC_AGENTATION_ENDPOINT).origin] });
  }
  if (env.VERCEL_ENV === "preview") {
    // Vercel adds its comments toolbar to preview deployments: https://vercel.com/docs/vercel-toolbar/managing-toolbar
    allow({
      "script-src": ["https://vercel.live"],
      "style-src": ["https://vercel.live"],
      "font-src": ["https://vercel.live", "https://assets.vercel.com"],
      "connect-src": ["https://vercel.live", "wss://ws-us3.pusher.com"],
      "frame-src": ["https://vercel.live"],
    });
  }
  return Object.entries(directives).map(([directive, sources]) => `${directive} ${[...new Set(sources)].join(" ")}`).join("; ");
}

/** For the library, the website and the design site. No page may frame them. */
export function pagePolicy(env: Environment): string {
  return policy(["'none'"], env);
}

/** For /extension-bridge. It reads files, makes previews and hosts agents as the app does; only the extension may frame it. */
export function bridgePolicy(env: Environment): string {
  return policy(EXTENSION_ORIGINS, env);
}
