import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { formatSetupCode } from "@/domain/agent-protocol";
import { getDb } from "@/persistence/db";
import { startAgentHost } from "./agent-host";

const BLOCKED = { id: "a-blocked", relayUrl: "https://other-relay.example" };
const WORKING = { id: "b-working", relayUrl: "https://relay.example" };

/** Addresses the host tried, in order. */
let attempts: string[];
const attemptsAt = ({ relayUrl }: { relayUrl: string }) => attempts.filter((url) => url.startsWith(relayUrl.replace("https:", "wss:"))).length;

beforeEach(async () => {
  attempts = [];
  vi.stubGlobal("WebSocket", class extends EventTarget {
    static OPEN = 1;
    binaryType = "blob";
    readyState = 0;
    constructor(url: string) {
      super();
      attempts.push(url);
      // Firefox throws here when the content security policy doesn't list the relay.
      if (url.startsWith("wss://other-relay.example")) throw new DOMException("Blocked", "SecurityError");
    }
    close() {}
  });
  for (const { id, relayUrl } of [BLOCKED, WORKING]) {
    await getDb().agentPairings.put({
      id, relayUrl, agentName: "Codex", pairKey: new Uint8Array(32), createdAt: 1, access: "suggest",
      setupCode: formatSetupCode({ relayUrl, appOrigin: "https://keepall.example", channelId: id, secret: new Uint8Array(32) }),
    });
  }
  // Only the retry timer: the database needs the real clock.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Lets the host read its pairings, without moving the retry timer. */
async function settle() {
  for (let round = 0; round < 30; round += 1) await new Promise((resolve) => setImmediate(resolve));
}

test("a relay the browser refuses to connect to leaves the other pairings connected", async () => {
  const stop = startAgentHost();
  await settle();
  expect(attemptsAt(BLOCKED)).toBe(1);
  expect(attemptsAt(WORKING)).toBe(1);
  stop();
});

test("a refused relay is tried again after 5 seconds, then 10, and not once the host stops", async () => {
  const stop = startAgentHost();
  await settle();
  vi.advanceTimersByTime(4_999);
  expect(attemptsAt(BLOCKED)).toBe(1);
  vi.advanceTimersByTime(1);
  expect(attemptsAt(BLOCKED)).toBe(2);
  vi.advanceTimersByTime(9_999);
  expect(attemptsAt(BLOCKED)).toBe(2);
  vi.advanceTimersByTime(1);
  expect(attemptsAt(BLOCKED)).toBe(3);
  stop();
  vi.advanceTimersByTime(10 * 60_000);
  expect(attemptsAt(BLOCKED)).toBe(3);
  expect(attemptsAt(WORKING)).toBe(1);
});
