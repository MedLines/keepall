// The relay's per-address budgets, from wrangler.jsonc: 600 frames and 60 new connections a minute.
// Locally the budgets reset when the wall clock reaches the next whole minute, for every address at once.
// So each test spends a budget of its own and keeps only a run that started and ended inside one minute.
import { after, before, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { startDevRelay } from "./dev-relay.ts";

let relay: Awaited<ReturnType<typeof startDevRelay>>;

before(async () => {
  relay = await startDevRelay();
});

after(() => relay.stop());

function channelId() {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
}

const WINDOW_MS = 60_000;
let addresses = 0;

/** A client address no other run has used, so its budgets start empty. The relay reads it from CF-Connecting-IP. */
function freshAddress() {
  addresses += 1;
  return `192.0.2.${addresses}`;
}

/**
 * Runs `run` with a fresh address until one run starts and ends in the same minute. The relay's clock reads
 * between this process's two readings, so every limit check in that run counted against one budget.
 */
async function inOneWindow<T>(t: TestContext, run: (address: string) => Promise<T>) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const started = Date.now();
    const result = await run(freshAddress());
    const ended = Date.now();
    if (Math.floor(started / WINDOW_MS) === Math.floor(ended / WINDOW_MS)) return result;
    // On a slow machine the rest of this minute may not fit another run, so that one starts with a whole minute.
    const left = WINDOW_MS - (ended % WINDOW_MS);
    const wait = left < 2 * (ended - started) ? left : 0;
    t.diagnostic(`The run crossed into the next minute, so it runs again in ${wait} ms`);
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  throw new Error("Three runs in a row crossed into the next minute");
}

/** Node's WebSocket accepts request headers. The Workers types in scope only know the browser's protocols argument. */
const NodeWebSocket = WebSocket as unknown as new (url: string, init: { headers: Record<string, string> }) => WebSocket;

function connect(id: string, role: "agent" | "library", address: string) {
  const socket = new NodeWebSocket(`ws://127.0.0.1:${relay.port}/v1/channels/${id}?role=${role}`, {
    headers: { "CF-Connecting-IP": address },
  });
  socket.binaryType = "arraybuffer";
  return new Promise<WebSocket>((resolve, reject) => {
    socket.addEventListener("open", () => resolve(socket), { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
}

/** The upgrade's status: 101 when the relay accepts it. */
function upgrade(address: string) {
  return new Promise<number>((resolve, reject) => {
    const request = http.request(`${relay.url}/v1/channels/${channelId()}?role=agent`, {
      headers: {
        Upgrade: "websocket", Connection: "Upgrade", "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
        "CF-Connecting-IP": address,
      },
    });
    request.on("upgrade", (response, socket) => {
      socket.destroy();
      resolve(response.statusCode ?? 0);
    });
    request.on("response", (response) => {
      response.resume();
      resolve(response.statusCode ?? 0);
    });
    request.on("error", reject);
    request.end();
  });
}

test("forwards a burst the size of a large file, then closes a socket that keeps flooding", async (t) => {
  const run = await inOneWindow(t, async (address) => {
    const id = channelId();
    const library = await connect(id, "library", address);
    let forwarded = 0;
    library.addEventListener("message", (event) => { if (typeof event.data !== "string") forwarded += 1; });
    const agent = await connect(id, "agent", address);
    const closed = new Promise<number>((resolve) => agent.addEventListener("close", (event) => resolve(event.code)));

    // A 100 MB file is up to 320 frames, sent back to back.
    for (let frame = 0; frame < 320; frame += 1) agent.send(Uint8Array.of(2, 0));
    const deadline = Date.now() + 5000;
    while (forwarded < 320 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 50));
    const burst = { forwarded, open: agent.readyState === WebSocket.OPEN };

    for (let frame = 0; frame < 600 && agent.readyState === WebSocket.OPEN; frame += 1) {
      agent.send(Uint8Array.of(2, 0));
      if (frame % 50 === 0) await new Promise((resolve) => setTimeout(resolve, 10));
    }
    const timedOut = new Promise<string>((resolve) => setTimeout(() => resolve("still open"), 5000));
    const flood = await Promise.race([closed, timedOut]);
    agent.close();
    library.close();
    return { burst, flood };
  });
  assert.deepEqual(run.burst, { forwarded: 320, open: true });
  assert.equal(run.flood, 1008);
});

test("refuses new connections from an address that opens too many", async (t) => {
  const statuses = await inOneWindow(t, async (address) => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 62; attempt += 1) statuses.push(await upgrade(address));
    return statuses;
  });
  assert.deepEqual(statuses, [...Array<number>(60).fill(101), 429, 429]);
});
