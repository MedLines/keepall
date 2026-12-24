# Limits on routes that fetch other sites

`/api/preview`, `/api/preview-image` and `/api/article` fetch an address the caller names. Each one checks the request the same way, in `src/server/fetch-target.ts`, before it fetches anything:

1. The `Origin` header must be Keepall's own. Browsers send it with every POST, so a request without one gets a 403.
2. The caller's network must be within its limit, or the answer is a 429 with `Retry-After`.
3. The body must be JSON under 16 KB with a `url` of at most 8,192 characters, or the answer is a 400.

`src/server/article-http.ts` then resolves the host, refuses it if any of its addresses is private, and connects only to an address it checked. Every redirect goes through the same steps.

## Limits in the app

| Route | Requests per network per minute |
| --- | --- |
| `/api/preview` | 300 |
| `/api/preview-image` | 300 |
| `/api/article` | 30 |

A network is one IPv4 address or one IPv6 /64, taken from the header Vercel sets (`src/server/request-network.ts`). Without Vercel, no header can be trusted, so all callers share one count.

These counts are best effort. They live in the memory of one server instance (`src/server/rate-limit.ts`), so they reset when an instance is replaced, and several instances each allow the full amount. The firewall rule below holds across instances.

## The Vercel Firewall rule to add

In the Vercel project, open **Firewall → Configure → New Rule**:

- **Name:** Limit page and image fetching
- **If:** Request Path equals `/api/preview`, **or** Request Path equals `/api/preview-image`, **or** Request Path equals `/api/article`
- **Then:** Rate Limit, Fixed Window
- **Time Window:** 60s
- **Request Limit:** 700
- **Key:** IP
- **Action:** Too Many Requests (429)

Save the rule, then select **Review Changes** and **Publish**. Start with the **Log** action if you want to watch it first.

Keep the 429 action. The app waits after a 429, but it records a 403 (Deny) or a challenge page as a failed preview. 700 is a little above what the app allows one network across the three routes, so the app's own limits answer first. Vercel counts per region, and the Hobby plan allows one rate limit rule per project ([Vercel's rate limiting documentation](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)).

## Large imports

After an import, the browser fetches previews for up to 300 links, two at a time, with up to two requests per link. If it gets a 429, `src/app/enrich-link-preview.ts` holds every preview request until the `Retry-After` time (one minute if there is none, two minutes at most), then asks for the same link again. Links that are waiting are not marked as failed.
