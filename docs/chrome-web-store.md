# Keepall Capture — Chrome Web Store

- Item ID: `ehloefgfecmfjbncknaoleakbnjhkpea`
- Published version: **0.7.0** (live in the Store on December 10, 2026)
- Update: **0.6.1**, the packaged note preview renders ==highlights==. Same permissions, listing, and privacy answers as 0.6.0, so only the package changes.
- Update: **0.7.0** translates the extension into French, Arabic and Spanish, following Chrome's language (`extension/_locales`), and mirrors its layout for right-to-left languages. It needs no new permissions and keeps the same privacy answers. The English listing is unchanged, and translated listings are added separately in the dashboard.
- Update: **0.7.1** fixes and polish, submitted for review on December 10, 2026, set to publish automatically once it passes. A connected AI agent stays reachable after the extension is updated, reloaded or re-enabled, and the bridge reloads itself within a minute if it failed to load or was closed (#69). The cleanup alarm keeps its one-minute schedule across worker restarts. The drawer's collection and tag chips, browse buttons and other controls match the app's current buttons (#65, #70, #79), menus and selects in the drawer open in place without shifting when pressed (#95), and Add files wraps its label instead of overflowing. The save notice closes on its own again after the pointer leaves it through the toolbar or tab strip (#111). The package replaces `note-preview.LICENSE.txt` and `INTER-LICENSE.txt` with one `THIRD_PARTY_NOTICES.txt` listing every bundled package, Tailwind and Inter with their licence texts (#87). Same permissions as 0.7.0. The `storage` and `alarms` justifications below now describe the agent bridge reloading, and the description says documents instead of listing file formats; both are in the dashboard. The three listing screenshots were replaced with the 0.7.1 drawer and save notice.
- Dashboard: `https://chrome.google.com/u/2/webstore/devconsole/a26d9a34-d805-4344-ac85-6e738455529d` (publisher account `/u/2/`).

Upload to the **existing item**. 0.6.0 adds agent access: once the user connects an AI agent in Keepall Settings, the
hidden bridge stays loaded while Chrome runs so the agent can reach the library, and the
toolbar icon shows a count with a **Review agent changes** menu item when an agent
suggests changes. The manifest adds `externally_connectable` for the Keepall origins so
the app can ask the extension to start that bridge. No new permissions.
Production must advertise `link-screenshot-v1` and `agent-host-v1`, and the relay must be
deployed, before the store update goes live.
The web app's package version is independent of the extension version.

## Draft preparation

1. Commit and push the reviewed release changes. Deploy the matching app bridge and updated privacy page before testing the production file workflow.
2. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), then **Keepall Capture**.
3. In **Package**, choose **Upload New Package** and upload `.qa/release/keepall-capture-0.7.1.zip` (`.qa/` is gitignored). Confirm **0.7.1**. If 0.7.0 is still pending review, the dashboard does not take a new package until that review is cancelled or finished.
4. In **Store listing**, use the description below. The short summary comes from the manifest.
5. In **Privacy practices**, use the single purpose and permission explanations below. Review the existing data categories and certifications against the actual dashboard fields. Retain the isolated website iframe disclosure.
6. Add the reviewer instructions below and save each edited tab. Verify the uploaded version, listing, privacy fields, and production workflow.
7. Leave **Submit for review** for the publisher. Do not submit or publish this draft.

The official [update instructions](https://developer.chrome.com/docs/webstore/update)
describe the Store update process. Uploading a package and saving draft metadata
are separate from submitting it for review.

## Store listing

The 0.5.0 submission was rejected on November 14, 2026 for keyword spam ("Yellow Argon"): the description listed file formats ("PNG, JPEG, GIF, WebP, AVIF, MP4, WebM, TXT, Markdown, or PDF"). Never list formats, brands, or other keywords in the description; describe each feature in plain words. The text below is what the dashboard holds.

**Description** — paste as plain text:

```text
Save pages, links, images, useful passages, and local files to your personal Keepall library. Keepall Capture works with the Keepall web app in this Chrome profile; you do not need to keep a library tab open to save.

SAVE FROM THE WEB
Click the toolbar icon to save the current page. Right-click a link to save its destination without opening it. Right-click an image to save the image itself. Right-click a video and choose Save video to Keepall (up to 100 MB; if a streamed video can't be handed over by the page, Keepall explains why). Highlight text and choose Save to Keepall to add the passage to the source link's note. Repeated selections do not add duplicate passages.

ADD CONTEXT AND FILES
Press Alt+K (Option+K on Mac) to open the capture drawer, using the same controls and appearance as the Keepall app. After a save, press Alt+Shift+K to move keyboard focus to the save notice. Edit the page title, write a plain-text or Markdown note, preview it, and choose collections and tags. Close keeps unfinished edits in that tab until you reload or close the tab; Discard draft removes them.

Use Add files to save images, videos and documents from your computer. You can also paste an image into the drawer. Save multiple images as one gallery or separate items, add an image caption or video note, and inspect or edit text-file contents. These become independent library items rather than attachments to the current page. Mixed files save separately. Progress and results show which files saved, with retry and cancellation controls. Bulk import opens the app's import dialog while preserving the extension draft.

SCREENSHOTS OF THE PAGE
After saving a page, the camera button in the confirmation adds a screenshot of what's on screen to the saved link. Scroll and add more, up to eight. You can also right-click an empty part of a page and choose Save page with screenshot. Screenshots are taken only when you click, and they stay in your local library.

KEEP ORGANIZING
After a quick save, open the item, organize it, or undo a new save. The organizer stays open after choosing a collection so you can add tags immediately. Search collection and tag lists, create a name when there are no matches, and clear the search with an easy-to-hit button. Already-saved links keep their organization unless you change it.

CONNECT AN AI AGENT (OPTIONAL)
In Keepall Settings, you can connect an AI agent so it can search your library, look at saved images, and suggest how to organize them. While Chrome runs, Keepall Capture keeps your library reachable for the agents you connected, without an open library tab. Messages between your browser and the agent are end-to-end encrypted. When an agent suggests changes, the toolbar icon shows how many items wait for your review; right-click the icon and choose Review agent changes. Nothing changes until you approve, unless you let an agent make small changes directly, and every agent change can be undone.

OPEN YOUR LIBRARY
Right-click the extension icon and choose Open Keepall library. It focuses an existing library tab without losing its current search or draft, or opens a new one. Visit https://www.keepall.app to browse, search, edit, and back up your library.

YOUR LIBRARY, ON YOUR DEVICE
No Keepall account is needed. Saved items and local file contents live in the Keepall website's IndexedDB in this Chrome profile. Each profile has its own library. The extension passes selected files locally to the app in your browser; it does not upload those files to cloud storage. Markdown preview runs locally and does not load remote images. Back up your library in Keepall Settings before clearing browser data.

IMAGE AND VIDEO PERMISSIONS, YOUR CHOICE
A right-clicked image or video hosted on another website may need permission for that host. Allow sites as needed, or optionally allow all websites from Options. Explicit local file selection and image paste do not need host permission. Options also includes a library connection check, shortcut help, and System, Light, or Dark appearance.

Page capture works on ordinary HTTP and HTTPS pages, not Chrome's internal pages. Right-click downloads of PDF files and standalone empty-note capture are not supported; use Add files for local documents. The default library is https://www.keepall.app; Options also supports a locally running Keepall instance. Link previews in the app may send saved URLs to Keepall's preview service. See the privacy policy for network-request details.
```

- **Category:** Tools
- **Language:** English
- **Homepage URL:** `https://www.keepall.app/`
- **Support URL:** `https://github.com/MedLines/keepall/issues`
- **Privacy policy URL:** `https://www.keepall.app/extension-privacy`
- **Mature content:** Off

Use real UI without private library content for Store screenshots. The ZIP does
not replace listing screenshots; manage those separately in the dashboard.

## Privacy practices

**Single purpose:**

```text
Save user-selected pages, links, images, text passages, and local files to the user's local Keepall library, with optional notes, collections, and tags, and access to that library.
```

**Permission justifications** — existing permissions only:

| Permission | Paste-ready explanation |
| --- | --- |
| `activeTab` | Read the current page URL and title after the user clicks the toolbar icon, invokes the capture shortcut, or selects Save to Keepall. Temporary access also lets the extension display capture controls and save feedback on that page. After the user clicks the camera action or Save page with screenshot, the same temporary access is used to capture the visible tab as an image for that saved link, with Keepall's own UI hidden during capture. |
| `scripting` | Display the capture drawer, local file controls, packaged note preview, save-result toast, and organizer on the page where the user invokes Keepall. Notify an open Keepall tab after confirmed library changes. |
| `offscreen` | Hold an invisible Keepall bridge page so explicit saves, local file transfers, and organization changes reach the app origin's local IndexedDB without opening a visible tab. The connection check reads organization through the same bridge without creating an item. File bytes pass through browser messages, not a server upload. After the user connects an AI agent in Keepall Settings, the same bridge page stays loaded while Chrome runs so that agent can reach the library. The bridge page holds the end-to-end encrypted agent connection; the extension only receives how many items wait for review. |
| `storage` | Store the chosen Keepall address and appearance, and whether the user connected an AI agent so the bridge loads at browser startup and after the extension is installed, updated, reloaded or re-enabled. Pending link retries may include the URL, title, entered note, and organization; they expire after ten minutes and are removed on confirmation or cleanup. Browser-session storage holds save-action identifiers and temporary editor records containing tab/editor IDs, source/library URLs, saved item IDs, and action tokens. File bytes, file-note contents, and directly selected passages are not written to extension storage. |
| `alarms` | Periodically remove expired pending link captures and temporary editor-session records, and, after the user connected an AI agent, reload the Keepall bridge page if it failed to load or was closed. |
| `contextMenus` | Provide Save to Keepall for images, links, and selected text, Save video to Keepall for videos, and Save page with screenshot for pages in webpage menus. In the extension icon's menu, provide Open Keepall library, and Review agent changes while an agent's suggestions wait for review. The save actions read the chosen target and source context; the icon-menu actions open or focus a Keepall page without capturing the current page. |
| `https://www.keepall.app/*` | Load the hidden Keepall bridge and notify open library tabs after changes. Saved content lives in this website origin's local IndexedDB in the user's browser profile. |
| `http://localhost/*` | Support users who choose a locally running Keepall address in Options. The default destination remains https://www.keepall.app. |
| Optional `*://*/*` | Download an image or video from its host only after the user chooses Save to Keepall or Save video to Keepall. Request permission for individual hosts, or let users optionally allow all websites from Options. This access is not needed for ordinary page links, selected text, explicitly chosen local files, or image paste. |

**Host permission justification:**

```text
https://www.keepall.app/* loads the hidden Keepall bridge and lets explicit captures, local file transfers, and organization changes reach that website origin's local IndexedDB. It also allows open library tabs to refresh after changes. http://localhost/* supports a locally running Keepall address chosen in Options. Optional *://*/* access downloads only images or videos the user explicitly selects through Save to Keepall or Save video to Keepall; users can allow individual hosts or optionally all websites. Local files are selected through the file picker or an explicit paste and do not need host-download access. The extension does not automatically collect page content or browsing history; a page screenshot is taken only after an explicit click on the camera action or Save page with screenshot.
```

**Remote code:** the dashboard no longer asks this question (checked November 22, 2026). The disclosure is kept here for reference:

```text
The extension embeds https://www.keepall.app/extension-bridge, or the configured localhost equivalent, in an iframe inside its offscreen document. The website's script runs in that isolated iframe without extension APIs and saves user-requested content to the website origin's local IndexedDB. If the user connects an AI agent, that iframe also opens an end-to-end encrypted WebSocket to Keepall's relay (a Cloudflare Worker) and answers the agent from the local library; the extension only learns how many items wait for review. `externally_connectable` lets Keepall pages ask the extension to keep this bridge loaded. The extension worker, injected scripts, drawer styles, and note controls/preview are packaged locally; they do not fetch or evaluate remote JavaScript.
```

**Data usage:** Disclose **Web history** for user-selected URLs/titles and
**Website content** for selected images, passages, local file contents, and capture
text. If the actual dashboard provides a separate **User-generated content**
category, include notes, captions, edited titles, collection names, and tags.
These declarations describe handled data, including local processing; they do
not mean the extension reads Chrome history or uploads the library. Review the
actual dashboard categories rather than adding unrelated categories.

**Temporary storage details:** Drawer drafts, selected File objects, pasted image
bytes, and file-note contents remain in tab memory. The hidden bridge keeps
transfer manifests, filenames, metadata, and results in memory; it releases its
file-byte buffers when processing settles, a receiving transfer is cancelled,
or the session expires. Inactive bridge sessions expire after ten minutes and
are pruned every thirty seconds. Editor-session records in extension session
storage expire after ten minutes of inactivity and are removed during cleanup
or when the tab closes; saved-result action tokens also expire after ten minutes.
Those records contain identifiers and source/library URLs, not file bytes or
file-note contents. Pending link retries are a separate storage path and can
include entered link-note text, as disclosed above.

**Certifications:** Review the existing statements about not selling data, using
it only for the single purpose, and not using it for creditworthiness or lending.
The privacy policy retains disclosures for link previews, website icons,
user-requested article fetches, hosting logs, and aggregate page-view analytics,
and adds the agent relay and what a connected agent receives (`/privacy#agents`).

## Reviewer test instructions

Paste-ready text, under 500 characters:

```text
No account needed. Open https://www.keepall.app in this Chrome profile. On an HTTPS page, click Keepall; try Organize, tags and Undo. Alt+K opens the drawer: add a local file, paste an image, preview Markdown. Save, then click the camera in the notice for a screenshot. Right-click a link, image or selection to save; allow the image host if asked. Right-click the extension icon > Open Keepall library. Internal pages cannot be captured. Agent access is optional.
```

## Local release verification — November 12, 2026

Unit tests (1533), type checking, extension bundle check, and the extension
Chromium cases passed locally. The deployed app at https://www.keepall.app
serves the `link-screenshot-v1` capability (found in its JavaScript chunks).
The packaged ZIP, unpacked into a disposable profile with only the public key
restored in the test copy, saved a page and stored a screenshot from the notice.
These were local tests with disposable profiles, not a physical toolbar click
or verification of the signed-in Store draft.

The prepared ZIP has version 0.5.0, valid archive integrity, no development key,
and a manifest otherwise identical to the source. Its SHA-256 is:

```text
fb59aa812f365b472ed961c8c06b60b082700b9c147118b5499be96173043af3
```

Production deployment, the live privacy page, the uploaded package, and saved
dashboard fields need separate verification before the publisher submits.

## Rebuild and identity

```bash
python3 scripts/package-extension.py .qa/release/keepall-capture-0.7.1.zip
```

The ZIP has `manifest.json` at its root and excludes the public development key.
The Store preserves the item ID when uploaded to the existing listing. The
source manifest retains the public key for unpacked bridge-compatible testing.
For tests of an extracted ZIP, restore only that public key in a separate test
copy; never alter the upload ZIP. Do not commit generated ZIPs or browser profiles.
