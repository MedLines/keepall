# Product analytics

Keepall sends a few named events to PostHog so the first-save funnel can be measured. Vercel Web Analytics still counts visits; PostHog answers "do new people save something, and do they keep saving?".

PostHog is off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time (see `.env.example`). It loads after mount in the app's root layout and never in `/extension-bridge`.

## Privacy rules

- Events carry an item's type and counts, never a title, link, note, file name or search term.
- Page URLs lose their query string and hash, except `utm_source`, `utm_medium`, `utm_campaign` and `ref`, and item IDs in paths become `:id` (`src/domain/product-analytics.ts`).
- No autocapture, session replay, heatmaps, surveys, feature flags or external scripts. No person profiles: events stay anonymous.
- PostHog keeps its anonymous ID in localStorage, not a cookie, and respects Do Not Track.
- A new event or property updates this file, the tests in `src/domain/product-analytics.test.ts` and, if it sends anything new, the privacy policy in all four languages.

## Events

| Event | When | Properties |
| :--- | :--- | :--- |
| `$pageview` | Page load and each pathname change (PostHog's own) | Cleaned URL and path |
| `first_save_prompt_viewed` | The empty library's first-save prompt renders | none |
| `capture_opened` | The save dialog opens, tracked in `CaptureHost.openCapture` so every route counts | `trigger`: `button`, `shortcut`, `bulk_import` or `extension_bulk_import` |
| `item_saved` | A new item appears in the library, from the app, the extension or another tab | `item_type`, `is_first`, `library_size` |
| `items_imported` | More than 10 new items appear at once | `count`, `library_size`, `is_first` |

Every event also carries `keepall_env`: `development` or `production`.

### How saves are found

Keepall has many save paths (dialog, paste, drop, extension, agents, imports), so saves are not reported from each one. `ProductAnalyticsRunner` looks for items created after a stored cursor whenever the library changes or the tab becomes visible, the same moments the library reloads. Each `item_saved` is timestamped with the item's `createdAt`, so an extension save the app notices later still lands at the right time. A Web Lock keeps two open tabs from reporting the same save.

The first check on a browser only sets the cursor, so a library that existed before analytics is not reported as new saves.

Known limits: a save made and trashed before the app looks is not counted; items restored from a backup keep their old `createdAt` and are not counted; ad blockers drop some events.

## Funnel: first save

Insights, New insight, Funnel, by unique users, conversion window 1 day:

1. `first_save_prompt_viewed`
2. `capture_opened`
3. `item_saved` where `is_first` = true
4. `item_saved` where `library_size` ≥ 3

The headline number is step 1 to step 3: the share of new people who save their first item on the day they first see the empty library. Filter `keepall_env` = `production` for real numbers.

Retention, by week: start event `item_saved` where `is_first` = true, return event `item_saved`.
