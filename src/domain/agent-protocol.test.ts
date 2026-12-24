import { describe, expect, it } from "vitest";
import {
  channelSocketUrl, concatBytes, createLibraryEndpoint, createResponseAssembler, formatSetupCode, newSetupCode, parseSetupCode,
  responseMessages, setupCodePairKey, createSession, helloFrame, newChannelId, newSessionNonce, randomBytes, readHello,
  createRequestAssembler, requestMessages,
} from "./agent-protocol";

/** The key each side works out for itself from one setup code. */
async function pair() {
  const code = newSetupCode("https://relay.example", "https://www.keepall.app");
  return { agentKey: await setupCodePairKey(parseSetupCode(formatSetupCode(code))!), libraryKey: await setupCodePairKey(code) };
}

describe("channel address", () => {
  it("builds WebSocket addresses for each side", () => {
    const id = newChannelId();
    expect(channelSocketUrl("https://relay.example", id, "agent")).toBe(`wss://relay.example/v1/channels/${id}?role=agent`);
    expect(channelSocketUrl("http://localhost:8787", id, "library")).toBe(`ws://localhost:8787/v1/channels/${id}?role=library`);
  });
});

describe("session", () => {
  async function sessions() {
    const { agentKey, libraryKey } = await pair();
    const agentNonce = readHello(helloFrame(newSessionNonce()))!;
    const libraryNonce = newSessionNonce();
    return {
      agent: await createSession(agentKey, "agent", agentNonce, libraryNonce),
      library: await createSession(libraryKey, "library", agentNonce, libraryNonce),
    };
  }

  it("carries messages both ways in order", async () => {
    const { agent, library } = await sessions();
    expect(await library.open(await agent.seal({ id: "1", tool: "search_items", args: { query: "a" } }))).toEqual({ id: "1", tool: "search_items", args: { query: "a" } });
    expect(await library.open(await agent.seal({ n: 2 }))).toEqual({ n: 2 });
    expect(await agent.open(await library.seal({ id: "1", ok: true, result: [] }))).toEqual({ id: "1", ok: true, result: [] });
  });

  it("rejects replayed, reordered, reflected, and tampered frames", async () => {
    const { agent, library } = await sessions();
    const first = await agent.seal({ n: 1 });
    const second = await agent.seal({ n: 2 });
    await expect(library.open(second)).rejects.toThrow("Out-of-order");
    await library.open(first);
    await expect(library.open(first)).rejects.toThrow("Out-of-order");
    const tampered = second.slice();
    tampered[tampered.length - 1] ^= 1;
    await expect(library.open(tampered)).rejects.toThrow();
    // A frame the agent sealed can't be bounced back to the agent as if the library sent it.
    await expect(agent.open(await agent.seal({ n: 3 }))).rejects.toThrow();
  });

  it("never opens a frame from an earlier connection", async () => {
    const { agentKey, libraryKey } = await pair();
    const nonce = newSessionNonce();
    const old = await createSession(agentKey, "agent", nonce, newSessionNonce());
    const current = await createSession(libraryKey, "library", nonce, newSessionNonce());
    await expect(current.open(await old.seal({ n: 1 }))).rejects.toThrow();
  });
});

describe("library endpoint", () => {
  it("answers each agent connection on its own session and drops a session after a bad frame", async () => {
    const { agentKey, libraryKey } = await pair();
    const sent: Uint8Array[] = [];
    const endpoint = createLibraryEndpoint(libraryKey, async (tool, args) => {
      if (args.fail) throw new Error("nope");
      return { tool, echo: args.q };
    }, (frame) => sent.push(frame));
    const prefixA = Uint8Array.of(1, 1, 1, 1, 1, 1, 1, 1);
    const prefixB = Uint8Array.of(2, 2, 2, 2, 2, 2, 2, 2);

    async function connectAgent(prefix: Uint8Array) {
      const nonce = newSessionNonce();
      await endpoint.receive(concatBytes(prefix, helloFrame(nonce)));
      const reply = sent.pop()!;
      expect(reply.slice(0, 8)).toEqual(prefix);
      return createSession(agentKey, "agent", nonce, readHello(reply.slice(8))!);
    }

    async function ask(prefix: Uint8Array, session: Awaited<ReturnType<typeof connectAgent>>, request: unknown) {
      await endpoint.receive(concatBytes(prefix, await session.seal(request)));
      for (let attempt = 0; attempt < 50 && !sent.length; attempt += 1) await new Promise((resolve) => setTimeout(resolve, 5));
      const reply = sent.pop()!;
      expect(reply.slice(0, 8)).toEqual(prefix);
      return session.open(reply.slice(8));
    }

    const a = await connectAgent(prefixA);
    const b = await connectAgent(prefixB);
    expect(await ask(prefixA, a, { id: "1", tool: "search_items", args: { q: "x" } })).toEqual({ id: "1", ok: true, result: { tool: "search_items", echo: "x" } });
    expect(await ask(prefixB, b, { id: "1", tool: "search_items", args: { fail: true } })).toEqual({ id: "1", ok: false, error: "nope" });

    await endpoint.receive(concatBytes(prefixA, Uint8Array.of(2, 0, 0, 0, 0, 0, 0, 0, 9, ...new Uint8Array(16))));
    await endpoint.receive(concatBytes(prefixA, await a.seal({ id: "2", tool: "search_items", args: {} })));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sent).toEqual([]);

    await endpoint.receive(`{"type":"agent-left","connectionId":"0202020202020202"}`);
    await endpoint.receive(concatBytes(prefixB, await b.seal({ id: "2", tool: "search_items", args: {} })));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(sent).toEqual([]);
  });
});

describe("large responses", () => {
  it("split into ordered chunks and come back whole", () => {
    const response = { id: "7", ok: true as const, result: { data: "x".repeat(25) } };
    const messages = responseMessages(response, 10);
    expect(messages.length).toBeGreaterThan(1);
    const assembler = createResponseAssembler();
    const results = messages.map((message) => assembler.accept(message));
    expect(results.slice(0, -1).every((result) => result === null)).toBe(true);
    expect(results.at(-1)).toEqual(response);
    expect(responseMessages(response)).toEqual([response]);
  });

  it("drop a response whose chunks arrive out of order", () => {
    const messages = responseMessages({ id: "8", ok: true, result: "y".repeat(40) }, 10);
    const assembler = createResponseAssembler();
    // Chunk 1 goes missing: everything after it is discarded rather than stitched together wrongly.
    for (const message of [messages[0], ...messages.slice(2)]) expect(assembler.accept(message)).toBeNull();
  });

  it("replace a response too large to send with an error", () => {
    expect(responseMessages({ id: "9", ok: true, result: "z".repeat(1000) }, 10)).toEqual([
      { id: "9", ok: false, error: "This answer is too large to send. Ask for fewer images or items." },
    ]);
  });
});

describe("setup codes", () => {
  it("round-trip and give both sides the same pair key", async () => {
    const code = newSetupCode("http://localhost:8787", "http://localhost:3001/settings");
    const text = formatSetupCode(code);
    expect(text).toMatch(/^keepall_[A-Za-z0-9_-]+$/);
    const parsed = parseSetupCode(` ${text}\n`)!;
    expect(parsed).toEqual({ ...code, appOrigin: "http://localhost:3001" });
    expect(await setupCodePairKey(parsed)).toEqual(await setupCodePairKey(code));
  });

  it("rejects anything that isn't a valid code", () => {
    expect(parseSetupCode("keepall_nope")).toBeNull();
    expect(parseSetupCode("sk-something")).toBeNull();
    const bad = newSetupCode("http://evil.example", "https://www.keepall.app");
    expect(parseSetupCode(formatSetupCode(bad))).toBeNull();
  });

  it("gives a relay that knows the channel but not the secret a different key", async () => {
    const code = newSetupCode("https://relay.example", "https://www.keepall.app");
    const key = await setupCodePairKey(code);
    expect(await setupCodePairKey({ ...code, secret: randomBytes(32) })).not.toEqual(key);
    // The key belongs to its channel too, so a code's secret is no use on another one.
    expect(await setupCodePairKey({ ...code, channelId: newChannelId() })).not.toEqual(key);
  });
});

describe("request chunking", () => {
  it("splits a large request and rebuilds it in order", () => {
    const request = { id: "big", tool: "save_file", args: { files: [{ name: "a.png", data: "x".repeat(2_500) }] } };
    const messages = requestMessages(request, 1_000);
    expect(messages.length).toBe(3);
    const assembler = createRequestAssembler();
    expect(messages.slice(0, -1).map((message) => assembler.accept(message))).toEqual([null, null]);
    expect(assembler.accept(messages.at(-1))).toEqual(request);
  });

  it("passes small requests through, restarts on a missing piece, and refuses requests over the limit", () => {
    const small = { id: "s", tool: "get_item", args: { id: "1" } };
    expect(requestMessages(small)).toEqual([small]);
    expect(createRequestAssembler().accept(small)).toEqual(small);
    const pieces = requestMessages({ id: "gap", tool: "save_file", args: { data: "y".repeat(3_000) } }, 1_000);
    const assembler = createRequestAssembler();
    assembler.accept(pieces[0]);
    expect(assembler.accept(pieces[2])).toBeNull();
    expect(assembler.accept(pieces.at(-1))).toBeNull();
    expect(() => requestMessages({ id: "huge", tool: "save_file", args: { data: "z".repeat(400 * 10) } }, 10)).toThrow("too large");
  });
});
