# Agent access

Let coding agents such as Claude Code, Codex, and OpenCode search, read, save to, and organize a Keepall library. The library stays in the browser's IndexedDB. Keepall's servers can't read it, can't read the agent's requests, and can't send commands to it.

Status: launched November 22, 2026 (see [Launch](#launch)). The relay, the app, and `@keepall/mcp` 1.0.0 are live; Keepall Capture 0.6.0 is in Chrome Web Store review.

## Constraints

- No installer, native app, or background service on the user's machine. The agent starts one npm package with `npx`, which needs Node.js 20 or newer.
- No library on the filesystem. IndexedDB through Dexie remains the only working store.
- The relay stores no library content and only ever sees ciphertext.
- The relay runs on the Cloudflare Workers Free plan at $0. The app stays on Vercel unchanged.
- No sync and no server-side copy of the library. `AGENTS.md` does not authorize sync.

Out of scope for this work: chat apps that can only connect to a remote URL (claude.ai, ChatGPT), because they would need a relay that can read requests. Also out: reading the library while Chrome is closed, semantic search, and a native messaging host.

## How it works

```
agent (Claude Code, Codex, OpenCode)
   │  MCP over stdin/stdout
npx @keepall/mcp            encrypts and decrypts, holds the pairing key
   │  WebSocket, encrypted frames
Cloudflare relay            Worker + one Durable Object per library, forwards frames
   │  WebSocket, encrypted frames
extension background worker → offscreen page → /extension-bridge → src/persistence → IndexedDB
```

The browser side reuses the existing extension bridge. `extension/offscreen.js` already loads a hidden `/extension-bridge` iframe that opens the library without a Keepall tab. The bridge advertises features (`file-transfer-v1`, `link-screenshot-v1`). Agent access adds `agent-v1` and routes each request to functions that already exist in `src/persistence` and `src/domain/search.ts`. It needs no new data layer.

### `@keepall/mcp`

A small Node package that the agent launches as a stdio MCP server. It lives only as long as the agent session. It connects to the relay when the agent makes a call and disconnects after about a minute with no calls. It encrypts every request and decrypts every result, so plaintext exists only on the user's machine and in the user's browser.

The package writes nothing to disk. Its key comes from the setup code in the agent's MCP config, passed with `--code` or `KEEPALL_CODE`. Agents connected through a link by version 1.1.1 or earlier keep their pairing key in a file readable only by the user (`~/.config/keepall/agent.json` or the platform equivalent). The package still reads that file, and `unpair` deletes it.

Setup is one entry in the agent's MCP config, pinned to a major version:

```json
{ "keepall": { "command": "npx", "args": ["-y", "@keepall/mcp@1", "--code", "keepall_…"] } }
```

### Relay

A Cloudflare Worker routes each connection to a Durable Object for that library, using the SQLite storage backend, which is the only one on the Free plan. The Durable Object accepts both WebSockets with the hibernation API and passes frames from one side to the other. It never parses, stores, or logs frame contents.

The relay stores, per library, a random channel ID, hashed connection tokens for each paired agent and browser, the extension's push subscription, and the sealed write queue. It can see when a library connects, how often, and how large the frames are.

### Waking the browser

Nothing stays connected while idle. When an agent's frame arrives and no browser is connected, the Durable Object sends a Web Push message to the extension. The extension's background worker wakes, connects, handles frames, and disconnects after about a minute without traffic.

A permanent connection does not fit the free plan. Chrome keeps an extension's background worker alive only if messages pass at least every 30 seconds. Pings from the extension count as billed requests. Pings from the relay need a timer, and a timer keeps the Durable Object awake, which uses most of the day's free duration for a single user.

## Pairing and encryption

1. The user creates a setup in Settings → Agents (see [Connecting from Keepall](#connecting-from-keepall)). Keepall makes a random channel ID and a random 256-bit secret, and puts both in the setup code.
2. The browser derives the pairing key from the secret with HKDF, bound to the channel ID, and stores it with the chosen access level.
3. The user pastes the setup into their agent. `@keepall/mcp` derives the same key from the same code.
4. For each connection, both sides send a fresh nonce through the relay and derive that session's keys from the pairing key and the nonces. The relay knows the channel ID but never the secret, so it can't answer for either side.
5. Frames use AES-256-GCM with a per-direction counter. Each side rejects replayed, reordered, or forged frames. A compromised relay can drop traffic but can't read it or issue commands.

Settings lists paired agents with their permission level and last use. Revoking one deletes its key in the browser and its token at the relay.

### Retired: connect links

Up to `@keepall/mcp` 1.1.1, an agent without a setup printed a `/connect#…` link for the user to approve. Connecting now has one path, the setup made in Keepall, where the user picks the agent and its access before anything can reach the library:

- **`/connect` only explains.** It drops the fragment unread, opens no connection, stores nothing, and leads to Settings → Agents. Versions up to 1.1.1 still print links, so the page stays.
- **Agents already connected through a link stay connected.** Their key is stored on both sides, and sessions work the same for both kinds of pairing.
- **Frame kinds 3 and 4** belonged to the link handshake and stay reserved.
- **Needs a release.** Agents get the new instruction once a version after 1.1.1 is published.

## Tools

Read tools, built in the spike:

| Tool | Behavior |
| --- | --- |
| `search_items` | Query plus optional type, collection name, tag name, and `has_images`. Uses the library's own search rules, including text found inside images. Each result has its ID, title, excerpt, tags, collection, picture count, and a link to open it in Keepall. |
| `get_item` | One item in full: note, caption, saved article or document text, text found in its images, palette, tags, and collection. Long text is cut at 30,000 characters and marked as cut. Shows up to 8 pictures per call, with `image_offset` to page through a gallery. |
| `view_images` | The main picture of up to 12 items at once, for comparing references like a moodboard. Reports IDs that are missing or have no picture. |
| `list_collections`, `list_tags` | Names and item counts. |

Pictures are every image in a gallery, a link's cover, page preview, and screenshots, a video's poster frame, and a PDF's first page. The browser decodes each one and re-encodes it as WebP: up to 1,568 px on the long side for `get_item` and 1,092 px for `view_images`, and smaller again if it would exceed about 600 KB. Originals never leave the library. The MCP server returns each picture as image content with a caption naming its item, so the model sees it the way it sees a pasted screenshot. Answers larger than one relay frame travel as ordered chunks of 512 KiB and are reassembled by `@keepall/mcp`.

Write tools, built:

| Tool | Behavior |
| --- | --- |
| `move_to_collection` | Puts items into a collection by name, creating it if needed. "Unsorted" takes them out. |
| `tag_items` | Adds and removes tags by name, creating new ones. Names ignore case. |
| `add_note` | Adds text below an item's note (a note's text, an image's caption), or replaces it. `format` sets Markdown or plain; left out, Keepall detects Markdown. A note that's already plain stays plain when text is added, unless the agent says Markdown. |
| `rename_collection` | Renames a collection unless the new name is taken. |
| `save_link`, `save_note` | Save new items with an optional note, collection, and tags. A link that's already saved gets organized instead of duplicated. Notes are Markdown when the text is (or `format` says so). The new item's ID is fixed when the agent asks and returned as `item_id` (or `item_id_after_approval`). |
| `save_file` | Saves images (one item each, or one gallery), MP4 and WebM videos, PDFs, and `.md` and `.txt` files, with the limits of Add files. `@keepall/mcp` reads `path` (on the agent's computer) or downloads `url`, checks type and size, and sends the bytes; requests over one relay frame go in ordered 512 KiB pieces (`requestMessages`). The browser checks the bytes again. Under "suggest", they wait in the `agentFiles` table until the user decides and the review shows them from there; applying saves them through `createImage`, `createDocument`, and `createVideo` with the IDs the agent was told, then records them in the change for Undo. Declining, or closing the review, deletes the waiting bytes. |
| `move_to_trash` | Moves items to Trash. Nothing is ever deleted permanently, and Trash is never emptied. |
| `check_changes` | The agent's access level, what waits for review, what the user applied or declined, and recent change IDs. |
| `undo_change` | Reverses one of the agent's own changes. |

Still planned: `export_context_pack`, which would return a collection, tag, or search in the existing context pack format (`src/domain/context-pack.ts`).

### Connecting from Keepall

Settings → Agents → **Connect an agent** sets up Claude Code, Codex, OpenCode, Claude Desktop, or any stdio MCP agent in one step:

1. **Choose** the agent and what it can do, then **Create setup**.
2. **Keepall makes a setup code** holding the relay, the app, a fresh channel, and a 256-bit secret. It saves the pairing straight away, deriving the pair key from the secret with HKDF and binding it to the channel. The bridge or an open tab starts listening on the new channel.
3. **The page shows the exact thing to paste,** with the code in it. For example: `claude mcp add -s user keepall -- npx -y @keepall/mcp@1 --code keepall_…`, `codex mcp add keepall -- …`, an `opencode.json` entry, or a `claude_desktop_config.json` entry.
4. **The agent connects** the first time it starts. There's no link to open and no approval round trip, since creating the setup was the approval. `@keepall/mcp` reads the code from `--code` or `KEEPALL_CODE` and needs no pairing file.

The code never passes through a server, but it works like an API key, and the page says so. Disconnect revokes it. The connected agent's card reads "waiting for its first request" until the agent makes one.

The relay address comes from `NEXT_PUBLIC_KEEPALL_RELAY_URL` at build time; on localhost it defaults to the dev relay on 8787. `NEXT_PUBLIC_KEEPALL_MCP_COMMAND` points development builds at a local checkout instead of the npm package.

This is the only way to connect. An agent started without a setup gets a plain instruction from every tool: open Settings → Agents at the full address, create a setup, and paste it. `keepall-mcp pair` prints the same instruction. See [Retired: connect links](#retired-connect-links).

### Noticing suggestions

While an agent's suggestions wait, the extension shows the number of items on its toolbar icon in every tab, with a tooltip naming the agent. The icon's right-click menu gains **Review agent changes (N)**, which opens or focuses `/review`. Save confirmations still show on the icon briefly, then clear back to the count. The bridge reports the count whenever suggestions change, and the extension only accepts it from the configured library address. The sidebar's **Agent review** entry and the library's Review button lead to `/review` too.

### Access, review, and undo

The user picks an access level when creating the setup and can change it in **Settings → Agents**:

- **Read only.** Every write tool returns an error that says how to allow changes. Pairings made before writes existed are read only.
- **Suggest changes**, the default. Every write joins that agent's one open proposal, so twenty small tool calls become one review at `/review`.
- **Make changes.** A call that touches 10 items or fewer applies at once. Larger calls still wait for review.

Reviewing follows Unsorted review and uses the library's own parts:

- **The review page, `/review`.** The agent's link and Settings → Agents both lead here. Changes are grouped by what they do, however many tool calls suggested them, and each item appears as a library card: the same shell, squircle media, and corner selection control. The control includes or leaves the item out of **Apply all**, and each group has **Include all** or **Leave out all**. Notes show your existing text next to the added text. Trash and replaced notes show in the danger color. A sticky bar shows how many changes are included.
- **Review one at a time, in place.** Clicking a card, pressing Space on a focused card, or choosing **Review one at a time** opens Unsorted review's dialog right on the review page, starting at that item:
  - **The item, large,** with a card listing what the agent suggested and why.
  - **The same Collection and Tags cards** as Unsorted review, pre-filled with the suggestion and editable.
  - **Note and Trash suggestions,** each in its own card with **Leave out** or **Keep item**.
  - **The same footer:** Back, Next (leaves the item as it is), **Apply changes**, and **Undo**.
  - **At the end,** **Apply the rest as suggested** or **Decline the rest**.
  
  Each item you apply is its own change with a before-copy.
- **From the library.** While suggestions wait, the library also offers **Review Claude Code's changes** where **Review Unsorted** sits, and it opens the same dialog over the library. `/?agent-review=1` opens it directly.

Settings → Agents summarizes waiting proposals with **Review changes**. Its **Recent changes** list groups the journal the way changes happened: everything applied from one review is one card, and each call that applied directly is its own card. Each card shows:

- **A plain summary** built from the before-copies, not the agent's request text, such as "Moved 3 items to “Design Inspiration”" or "Tagged 9 items: “dark ui”, “cards”, “fintech”".
- **A strip of the items' thumbnails** in the library's list-thumbnail style.
- **Undo** or **Undo all**.
- **Show all items,** listing each item with what happened to it, and Undo for items applied on their own.

Undone cards are dimmed and show when they were undone. Agents can pass an optional `reason` with each write, which appears beside the change.

Suggestions remember a fingerprint of what they saw: each target item's collection, tags, note text and Trash state. Your later edits to those fields skip the suggestion with a reason. Background updates, such as a fetched link preview, don't.

Every applied change is stored in a journal with a before-copy of every row it touches, written in the same IndexedDB transaction as the change itself, so no change can land without its copy. When a backup folder is connected, applying a reviewed proposal also writes a full folder backup first. If that backup fails, the change still applies, and the result says the folder backup failed.

Undo restores only the fields agents can change: collection, tags, note text, and Trash state. It leaves anything the user edited since and lists it. Unrelated later updates, like a fetched link preview, survive. Items the agent created go to Trash. Collections and tags the agent created are removed only when nothing uses them.

Proposals record each target item's version when suggested. If the user edits an item before applying, that part is skipped and the reason is shown. Agents send a fresh request ID with every call, and the library remembers them, so a call re-sent after a reconnect never applies twice.

### Designed for simple agents

- **Forgiving input.** Write tools accept one ID or a list, tags as a list or a comma-separated string, and names regardless of case.
- **A next step in every result.** Each write result ends with `what_to_do_next`, a plain instruction. For example: "Tell the user exactly this: I've suggested 7 changes to your Keepall library. Review them here: <link>. After they say they've reviewed them, call check_changes."
- **Errors say how to fix the call.** For example, "No collection is named X. Use list_collections to see the names."
- **A CLI for agents without MCP.** `keepall-mcp tools` lists the same tools, and `keepall-mcp call <tool> '<json>'` runs one.
- **An eval.** `scripts/agent-eval.mjs` seeds a messy library (design and cooking links, notes, two images, two junk entries), makes a setup for it in Settings, gives an agent one vague request ("tidy up my library…"), applies what it suggested, and scores the result. On November 21, 2026, Claude Haiku passed all 7 checks through the CLI in 7 tool calls and 37 seconds. It grouped design and cooking separately, tagged both images, summarized both notes, and trashed only the junk. It also handed the user the review link from `what_to_do_next`. Running the eval with `--agent claude` drives Claude Code over MCP, but that needs a signed-in `claude` CLI.

Saved pages are untrusted text. Results mark library content as data, and context packs keep their existing filter that drops agent instruction files such as `CLAUDE.md`.

Each Chrome profile and site origin has its own library, so the library is the one the setup was made in. The extension's configured library address is the default.

## When the browser is offline

Reads fail with a clear error: "Keepall isn't reachable. Open Chrome with the Keepall extension and try again."

Writes can go to a sealed queue. `@keepall/mcp` encrypts the write with the library's public key before sending it, so the relay stores only ciphertext it can't open. The extension applies queued writes through the same persistence functions on its next connection and reports a receipt to the agent the next time it connects. The queue holds at most 100 writes per library for 7 days.

## Free plan budget

Figures from Cloudflare's Workers and Durable Objects pricing and limits pages, last updated November 13, 2026. Daily limits reset at midnight UTC. Exceeding one returns errors (Error 1027 for Workers). The docs describe no charges on the free plan, and the account must never subscribe to Workers Paid.

| Limit (per day) | Free | Use per burst of agent calls |
| --- | --- | --- |
| Worker requests | 100,000 | 2 (agent connects, browser connects) |
| Durable Object requests | 100,000 | 2, plus 1 per 20 incoming messages. Outgoing messages are free. |
| Durable Object duration | 13,000 GB-s, about 28 hours of one 128 MB object | Only while handling a frame. Hibernated objects aren't billed. |
| CPU per request | 10 ms | Under 1 ms. The relay forwards bytes and does no crypto. |
| Storage | 5 GB total, 100,000 rows written | Tokens, push subscriptions, sealed queue |
| Egress | Not billed | |

A heavy user with 20 sessions of 10 calls a day uses about 40 Worker requests and 60 Durable Object requests. The free plan covers roughly 1,600 such users a day.

Rules that keep it there:

- The Durable Object never awaits the other side. It forwards each frame when it arrives and returns, so it can hibernate between frames. `@keepall/mcp` owns request timeouts.
- No timers or alarms, except a cleanup alarm while the sealed queue is non-empty.
- The Worker rejects connections without a valid token before they reach a Durable Object.
- Per-address rate limits and a frame size cap. The Worker refuses a 61st new connection from one IP address within a minute (429) before any Durable Object runs. Each channel checks its sockets' IP against a shared budget of 600 frames a minute, once per 20 frames so forwarding never waits, and closes a socket over budget (1008). Frames are capped at 1 MiB; Durable Objects accept up to 32 MiB. Larger results go in chunks.
- The relay uses the free `workers.dev` subdomain, so `keepall.app` DNS stays where it is.

The main risk is abuse that exhausts the daily quota. Agent access would stop for everyone until midnight UTC. Libraries are unaffected. The rate limits stop one address from flooding frames or opening channels in bulk. They don't stop many addresses, or a slow trickle that keeps Durable Objects awake: the free plan's 13,000 GB-s a day is about 29 hours of one object awake. Workers Paid turns that from an outage into a bill.

## Trust

The promise is "Keepall's servers can't read your library or your agents' requests, and can't send commands to it." To make it checkable:

- Open-source the relay and `@keepall/mcp` in this repository.
- Publish `@keepall/mcp` with npm provenance, so anyone can confirm the package was built from the public source.
- Keep its dependencies minimal. Node's built-in `crypto` covers X25519, HKDF, and AES-GCM.
- The setup snippet pins a major version.

The agent's model provider sees whatever the agent reads. The user chose that provider, and the help page should say so.

## Spike

These claims are unverified. The spike answers them before any slice ships.

| Question | Pass condition |
| --- | --- |
| Can an extension receive Web Push without showing a notification? | Push wakes the background worker in Chrome 116+ (or a newer minimum we accept) with no notification. If not, fall back to extension pings while connected, which caps the free plan at about 460 always-connected users. |
| Do push and the relay connection add manifest permissions that trigger Chrome's re-consent prompt for existing users? | No prompt, or the permission can be optional and requested from Settings. |
| Does the offscreen bridge stay usable for a burst of calls after a push wake? | First call answers in under 3 s, later calls under 300 ms. |
| Does WebCrypto in the extension and bridge support X25519? | Works at the chosen minimum Chrome version. |
| Real Cloudflare usage | One day of scripted use shows request and duration counts that match the budget above. |
| The Durable Object CPU and per-object storage limits | The docs contradict themselves (30 s or 10 ms CPU, 10 GB or 1 GB storage). Measure. |
| Do Claude Code, Codex, and OpenCode start `npx -y @keepall/mcp@1` from their MCP config? | Each one lists the tools and completes `search_items`. |

Spike scope: a Worker and Durable Object that forward opaque frames, a minimal `@keepall/mcp` with pairing, and the extension answering `search_items` through `/extension-bridge`.

## Spike results

Built on `spike/agent-relay`. Everything runs locally: the relay under `wrangler dev`, the app under `next dev`, and the unpacked extension.

| Piece | Where |
| --- | --- |
| Shared protocol: setup code, HKDF pair key, per-connection AES-GCM sessions, library endpoint | `src/domain/agent-protocol.ts` |
| Read tools and picture resizing | `src/domain/agent-tools.ts`, `src/persistence/agent-tools.ts`, `src/persistence/agent-images.ts`, `packages/mcp/src/tools.ts` |
| Pairings, stored only on this device and never in backups | `src/persistence/agent-pairings.ts` (database version 13) |
| Library host, elected through a Web Lock, in the hidden bridge or an open tab | `src/app/extension-bridge/agent-host.ts`, `src/app/agent-host-runner.tsx` |
| Page old connect links lead to; it only explains where connecting starts | `src/app/(app)/connect/` |
| Relay Worker and Durable Object | `packages/relay/` |
| Stdio MCP server and `unpair`, `search` commands | `packages/mcp/` |
| Extension: start the bridge on Chrome startup and after pairing | `extension/worker.js`, `extension/offscreen.js`, `externally_connectable` in the manifest |

Tests: protocol and tool unit tests in Vitest, five relay tests against `wrangler dev`, MCP tests that drive the stdio server through a real relay, and `e2e/agent-access.spec.ts`, which connects with a setup from Settings in Chromium with the extension loaded, closes the tab, and gets search results from the extension's hidden bridge.

What the spike showed:

- **Push may not be needed while Chrome runs.** The extension's offscreen document already outlives its background worker, so the bridge inside it can hold the relay connection with no pings and no push. The idle connection sends nothing, so the Durable Object hibernates. Still unverified: whether that connection survives hours idle, sleep and resume, and network changes, and whether Cloudflare closes long-idle hibernated sockets. Measure this with a deployed relay before building push.
- **The agent has to speak first.** The relay only routes library frames to an agent connection it has seen, so the agent announces itself when the library appears, during pairing and after.
- **WebCrypto X25519 works** in Node 24 and in the Chromium build Playwright ships. The minimum Chrome version for X25519 is still unchecked against the extension's `minimum_chrome_version` of 116.
- **No new extension permissions.** The change adds `externally_connectable`, `runtime.onStartup`, and `runtime.onMessageExternal`. Confirm in the Chrome Web Store dashboard that it doesn't trigger a warning.
- **The pairing link reached browser history**, where it could sync. Links are retired now; see [Retired: connect links](#retired-connect-links).
- **The extension isn't always there.** In the first hands-on test, pairing worked but the extension in Chrome wasn't loading the bridge, so searches never reached the library. Two changes came out of it. First, an open Keepall tab now answers agents too: the bridge and every tab ask for the same Web Lock, so one context per browser profile holds the relay connections, and the next one takes over when it closes. Second, the agent's errors name the missing piece (relay, no connected browser, handshake, or slow answer) and the library address to check.
- **A retry on a connection that already knows the library is gone** fails in about 3 seconds instead of waiting out the 30-second timeout.
- **Retried requests could run twice.** When the library reconnects mid-request, the agent re-sends under the new session. Write tools now carry request IDs the library remembers, so a re-sent write applies once.

Not done in the spike: deploying the relay (needs a Cloudflare login), measuring real usage, publishing `@keepall/mcp` (it imports `src/domain` directly, so publishing needs a bundling step, and running from source prints a Node module-type warning), checking Codex and OpenCode, revoking pairings in Settings, and push.

### Try it locally

```bash
pnpm --filter @keepall/relay dev
```

```bash
pnpm dev
```

Load `extension/` unpacked and set its library address to `http://localhost:3000`. In the same Chrome profile, open `http://localhost:3000/settings#agents-connect-heading`, choose Claude Code and what it can do, then **Create setup**. To run your checkout instead of the npm package, keep the code and swap the command:

```bash
claude mcp add keepall -- node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON /absolute/path/to/keepall/packages/mcp/src/cli.ts --code keepall_…
```

Setting `NEXT_PUBLIC_KEEPALL_MCP_COMMAND` to that `node … cli.ts` command makes Settings show it for you. Start a new session and ask Claude Code to search Keepall.

## Launch

Launched November 22, 2026:

- **Relay.** `keepall-relay` runs at `https://keepall-relay.keepall.workers.dev` with `ALLOWED_ORIGINS=https://www.keepall.app` (set by `pnpm --filter @keepall/relay run deploy`). Browser upgrades from other origins get 403 before any Durable Object runs, so other sites can't spend the daily quota. Agents send no Origin and are unaffected. Local `wrangler dev` allows every origin.
- **App.** Vercel Production has `NEXT_PUBLIC_KEEPALL_RELAY_URL`, read at build time. Without it, Settings says agent access isn't available. Preview deployments can't use the production relay.
- **`@keepall/mcp` 1.0.0** is on npm. `packages/mcp/build.mjs` bundles the CLI into one file with the package version and the Keepall address. The relay's address comes from each setup code. 1.0.0 was published by hand, because npm needs a package to exist before trusted publishing can be set up. Later releases: bump the version and push a `mcp-v<version>` tag; `.github/workflows/publish-mcp.yml` tests and publishes with provenance through npm trusted publishing. The package is listed in the official MCP Registry as `io.github.MedLines/keepall` (`packages/mcp/server.json`, `mcpName` in its package.json). After approving a staged npm release, set the same version in `server.json` and run the "Publish to the MCP Registry" workflow (`.github/workflows/publish-mcp-registry.yml`) by hand; it checks the npm version is live, then publishes with GitHub OIDC.
- **Checked end to end** on launch day: the published package searched the production library through the relay.
- **Extension 0.6.0** was submitted for review on November 22. It adds `externally_connectable` and the review badge, with no new permissions. Until it is approved, agents reach the library only while a keepall.app tab is open. Store copy and privacy answers are in `docs/chrome-web-store.md`.
- **Privacy.** `/privacy#agents` says what the relay sees, that what an agent reads goes to its AI provider, and how to revoke. `/extension-privacy` covers the bridge staying loaded and the review count.

## Slices after the spike

1. Read tools: `search_items`, `get_item`, `list_collections`, `list_tags`, `export_context_pack`. Pairing, revocation, and the paired agents list in Settings.
2. Writes with provenance: `save_link`, `save_note`, `trash_item`, items from agents marked in Unsorted, optional approval in the browser.
3. `organize` with proposals, using the existing organization preview.
4. Sealed write queue for offline writes.
5. Help page, extension store listing, and privacy page updates describing exactly what the relay can and can't see.
