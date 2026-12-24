# Product analytics

Keepall sends named events to PostHog to measure the first-save funnel and which features people use. Vercel Web Analytics still counts visits; PostHog answers "do new people save something, and do they keep saving?".

PostHog is off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time (see `.env.example`). It loads after mount in the app's root layout and never in `/extension-bridge` or the design site.

## Sent through keepall.app

posthog-js sends to `/klp` on Keepall's own origin (`api_host`, from `ANALYTICS_PROXY_PATH` in `src/domain/product-analytics.ts`), so blockers that block PostHog's domains don't drop events. `ui_host` stays `https://eu.posthog.com`. The rewrites in `next.config.ts` (`afterFiles`; no page lives at `/klp`), following [PostHog's Next.js proxy guide](https://posthog.com/docs/advanced/proxy/nextjs) for the EU region:

| Path | Goes to |
| :--- | :--- |
| `/klp/static/:path*` | `https://eu-assets.i.posthog.com/static/:path*` |
| `/klp/array/:path*` | `https://eu-assets.i.posthog.com/array/:path*` |
| `/klp/:path*` | `https://eu.i.posthog.com/:path*` |

The project must be in PostHog's EU region; a US project needs the `us.` hosts instead. Keepall sets no cookies, so nothing of the visitor's is forwarded beyond what PostHog's own requests carry.

PostHog's API paths end in a slash (`/klp/e/`), and Next's built-in redirect would strip it before the rewrite. So `skipTrailingSlashRedirect` is on, and the first entry in `redirects()` puts Next's redirect back (`/about/` → `/about`, 308) for every path outside `/klp/`, so pages keep a single URL.

The service worker (`src/app/sw.ts`) sends `/klp/*` straight to the network, never to Cache Storage; POSTs never pass through its routes. There is no `proxy.ts` and no `connect-src` policy on app pages, so neither needs an exception.

## Turning it off in a browser

Settings, General, "Share anonymous usage stats" switches analytics off and on for this browser. Off takes effect at once: queued events are dropped and a loaded PostHog opts out. On starts PostHog again, or opts it back in, without a reload. Saves made while it was off are never reported: turning it on moves the save cursor to now. The row is hidden in a build without a key; with Do Not Track on it shows Off and can't be changed, since PostHog respects Do Not Track anyway.

The switch is stored in localStorage (`keepall:analytics-off`), so it is per browser and per profile, and it is the same switch as the address parameter below. `analyticsSharingOn()` and `setAnalyticsSharing(on)` in `src/app/product-analytics.ts` read and write it; `ProductAnalyticsRunner` follows it, in other open tabs too.

### Leaving your own browsers out

Visit any Keepall page with `?analytics=off`, such as `https://www.keepall.app/?analytics=off`, and that browser stops sending analytics: PostHog is not loaded and no events are sent, from that page load on. `?analytics=on` turns it back on. Keepall removes the parameter from the address once it has read it.

Do it on each browser and profile you use, and again in each incognito session you test in, since those start with empty storage. It does not touch events already sent.

## Privacy rules

- Events carry types, counts and outcomes, never a title, link, note, file name, collection or tag name, or search term. `search_used` sends the result count and word count, not the words.
- Page URLs lose their query string and hash, except `utm_source`, `utm_medium`, `utm_campaign` and `ref`, and item IDs in paths become `:id` (`src/domain/product-analytics.ts`).
- No autocapture, session replay, heatmaps, surveys, feature flags or external scripts. No person profiles: events stay anonymous.
- PostHog keeps its anonymous ID in localStorage, not a cookie, and respects Do Not Track.
- A new event or property updates this file, the tests in `src/domain/product-analytics.test.ts` and, if it sends anything new, the privacy policy in all four languages.

## Events

| Event | When | Properties |
| :--- | :--- | :--- |
| `$pageview` | Page load and each pathname change (PostHog's own) | Cleaned URL and path |
| `first_save_prompt_viewed` | The empty library's first-save prompt renders, once per page session | none |
| `sample_items_added` | "Try with sample items" in the empty library finishes (not when an undo brings removed samples back) | `count`: samples created by this click; 0 when they were already there or came back from Trash |
| `capture_opened` | The save dialog opens, tracked in `CaptureHost.openCapture` so every route counts | `trigger`: `button`, `shortcut`, `bulk_import` or `extension_bulk_import` |
| `item_saved` | A new item appears in the library, from any tab or the extension | `item_type`, `source`, `is_first`, `library_size` |
| `items_imported` | New items from an import, or more than 10 from one source at once | `source`, `count`, `library_size`, `is_first` |
| `save_failed` | The save dialog shows an error | `reason`: `organise_failed`, `<kind>_<code>` from a validation error such as `image_too_large`, `storage_full` or `unknown` |
| `import_completed` | A bookmarks, files, image-folder or backup import finishes | `kind`: `bookmarks`, `files`, `image_folder`, `backup_merge` or `backup_replace`; counts such as `added`, `merged`, `skipped`, `failed` |
| `extension_store_clicked` | Any link to the Chrome Web Store is clicked | `page`, `placement`: `footer`, `navigation` or `page` |
| `search_used` | A library search settles for 1.2 s; the same words are counted once | `result_count`, `has_results`, `scope`, `word_count` |
| `item_opened` | An item page loads | `item_type`, `from`: `search`, `library` or `direct` |
| `jump_palette_used` | A result is chosen in the jump palette | `result_kind` |
| `backup_folder_connected` | A backup folder is chosen or reconnected | `action`: `choose` or `reconnect` |
| `backup_folder_turned_off` | Folder backups are turned off | none |
| `backup_exported` | A backup file is downloaded | none |
| `backup_failed` | A backup fails | `kind`: `export`, `automatic`, `choose`, `reconnect` or `save`; `reason` for folder backups |
| `agent_connected` | A setup for an AI agent is created in Settings, Agents: once per setup, before the agent's first request. Not sent when creation fails or when access is changed later. See [the change in December 2026](#agent_connected-changed-in-december-2026) | `access`: `read`, `suggest` or `change`, as chosen for the setup |
| `agent_review_decided` | Suggested changes are applied or declined | `decision`: `apply_all`, `decline_all`, `item_applied`, `item_declined`, `apply_rest` or `decline_rest` |
| `app_installed` | The browser reports the app was installed | none |
| `library_summary` | Once a day per browser, on the first app load | `library_size`, `organised_items`, `organised_share` (percent with a collection or tag), `collections`, `tags`, `backup_folder_on`, `agents_connected` |

Every event also carries `keepall_env` (`development` or `production`), `ui_language`, `theme` (`light` or `dark`), `theme_choice` (`system` or `chosen`) and `display_mode` (`browser` or `installed_app`).

### `agent_connected` changed in December 2026

Before the release that retired connect links, this event fired when the user approved a link on `/connect` and the agent finished connecting. Setups made in Settings weren't counted. It now fires when a setup is created in Settings, whether or not the agent ever connects. The two periods count different things, so don't compare them directly.

### How saves are found

Keepall has many save paths (dialog, paste, drop, extension, agents, imports), so saves are not reported from each one. `ProductAnalyticsRunner` looks for items created after a stored cursor whenever the library changes or the tab becomes visible, the same moments the library reloads. Each `item_saved` is timestamped with the item's `createdAt`, so an extension save the app notices later still lands at the right time. A Web Lock keeps two open tabs from reporting the same save.

Each new item gets a `source`, worked out in `resolveSaveSource`:

1. `agent` when the agent change log (`agentChanges`) records creating it.
2. An id mark from `src/app/save-source-hints.ts`: the save dialog marks `app`, the extension bridge marks `extension`.
3. A time window: imports open an `import` window while they run, for items whose ids the import code does not return. A window a closed tab left open ends after an hour.
4. Otherwise `unknown`.

Marks and windows live in localStorage for a week and hold only ids, a source and times. The bridge imports that module, which loads no analytics code.

Sample items (the fixed ids in `src/domain/sample-items.ts`) are not saves: `listItemsCreatedAfter`, `countActiveItems` and `readLibrarySummary` leave them out, so they never send `item_saved` or `items_imported`, and a visitor's first own save still has `is_first` = true and a `library_size` without them. Adding them sends `sample_items_added` instead.

The first check on a browser only sets the cursor, so a library that existed before analytics is not reported as new saves.

Known limits: a save made and trashed before the app looks is not counted; items restored from a backup keep their old `createdAt` and are not counted; blockers that block by path or by script still drop some events.

## Funnel: first save

Insights, New insight, Funnel, by unique users, conversion window 1 day:

1. `first_save_prompt_viewed`
2. `capture_opened`
3. `item_saved` where `is_first` = true
4. `item_saved` where `library_size` ≥ 3

The headline number is step 1 to step 3: the share of new people who save their first item on the day they first see the empty library. Filter `keepall_env` = `production` for real numbers.

Retention, by week: start event `item_saved` where `is_first` = true, return event `item_saved`.

## Other questions these events answer

- Do samples help people start: `sample_items_added`, then how many of those people later have `item_saved` with `is_first` = true.
- Where saves come from: Trends, `item_saved`, breakdown by `source`. Add `items_imported` summed by `count` for imports.
- Does the extension pay off: `extension_store_clicked` by `placement`, then how many people later have `item_saved` with `source` = `extension`.
- Can people find things again: share of `search_used` with `has_results` = false; `item_opened` broken down by `from`.
- Are backups set up and working: `library_summary` where `backup_folder_on` = true over all summaries; `backup_failed` by `kind` and `reason`.
- Do people organise: average `organised_share` in `library_summary`.
- Agents: `agent_connected` by `access`; `agent_review_decided` by `decision`.
