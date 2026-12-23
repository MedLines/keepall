# Content security policy and offline download

## Content security policy

`next.config.ts` sends a `Content-Security-Policy` with every page. `src/app/content-security-policy.ts` builds it: `pagePolicy` for the library, the website and the design site, and `bridgePolicy` for `/extension-bridge`. The two differ only in who may frame the page: nobody, or Keepall Capture. `/sw.js` keeps its own policy.

| What Keepall does | What the policy allows |
| --- | --- |
| Theme, language and Next's page data scripts | inline scripts |
| Text recognition and scanned PDFs | WebAssembly (`'wasm-unsafe-eval'`), same-origin and blob workers |
| Local images, videos, PDFs and exports | `blob:` and `data:` |
| Favicons of saved links | images from any site |
| Agent access | a WebSocket to the relay set at build time |
| A PDF an agent sent, before it's saved | a `blob:` frame for the browser's PDF viewer |
| Product analytics and Vercel Analytics | nothing extra: both go through Keepall's own address |

### What it protects

It blocks scripts, workers and plugins from other sites, `eval` in production, requests to anywhere but Keepall and its relay, forms sent elsewhere, and other sites framing Keepall.

It does not stop an inline script that gets into a page. Pages are static, and Next writes each page's data as inline scripts that change with every page and build, so a fixed header can't list their hashes. Nonces would need every page rendered on request, which would end static pages and the offline library. An injected script could also put data in the address of an image or of a page it opens. Escaping what Keepall renders stays the main defence.

### Relay address

The policy allows the relay in `NEXT_PUBLIC_KEEPALL_RELAY_URL`, read when the app is built, and no other. Each pairing stores the relay address it was made with. A pairing made with another address, such as a self-hosted relay used with keepall.app, stops connecting. The same happens to every existing pairing if the variable changes to a new address: people have to connect their agents again. To move the relay, allow the old address too for as long as old pairings matter.

A build without the variable allows any port on `localhost` and `127.0.0.1`, for the development relay and the browser tests. On Vercel a build without it allows no relay, because agent access is off there.

### Development and previews

`pnpm dev` adds `'unsafe-eval'` for React and Turbopack, Vercel Analytics' debug script, and servers on this computer for hot reload and Agentation. `NEXT_PUBLIC_AGENTATION_ENDPOINT` is allowed when set. Vercel preview deployments also allow Vercel's toolbar; production doesn't, so the toolbar can't load there.

### Adding something the policy blocks

The browser console names the directive. Add the narrowest source to `src/app/content-security-policy.ts` with the reason, and cover the feature in `e2e/content-security-policy.spec.ts`, which fails on any violation:

```sh
pnpm build
pnpm exec playwright test e2e/content-security-policy.spec.ts e2e/offline-precache.spec.ts
```

Never add `'unsafe-eval'` outside development.

## Offline download

Installing the service worker downloads what the library needs offline. `isOnlineOnlyAsset` in `next.config.ts` leaves out files that only the website (`WEBSITE_ROUTES`, in every language) or the design site loads, and the pictures in `public/blog`, `public/help` and `public/marketing` that website pages import. It follows webpack's chunk graph, so a chunk the library shares always stays in. Website pages still open online, and their files are cached as they load.

Measured on production builds, uncompressed:

| | Files | Size |
| --- | --- | --- |
| Before the exclusions (`c3eb799`) | 482 | 15.21 MB |
| After | 288 | 9.34 MB |

PDF.js accounts for 188 of those files and 4.31 MB.

The PDF.js files stay in the download. A PDF can need any of the character maps and standard fonts, and which ones is known only when it opens. If they were cached on first use, a PDF saved online and first opened offline could show missing text.
