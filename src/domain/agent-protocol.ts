// Agent access wire protocol. Shared by the browser library host and the Node `@keepall/mcp` package,
// so it uses only WebCrypto and erasable TypeScript, with no imports. See docs/agent-access-plan.md.

export const AGENT_PROTOCOL_VERSION = 1;

/** Peer-to-peer frame kinds, carried in the first byte. The relay never reads past the connection prefix. */
export const FRAME_HELLO = 1;
export const FRAME_SEALED = 2;
// 3 and 4 carried the retired connect links' handshake. Agents on @keepall/mcp 1.1.1 and earlier still send and read
// them, so don't give those numbers a new meaning.

/** The relay prefixes frames to and from the library with the agent connection they belong to. */
export const CONNECTION_ID_BYTES = 8;
const KEY_BYTES = 32;
const NONCE_BYTES = 16;
const COUNTER_BYTES = 8;

export type Bytes = Uint8Array<ArrayBuffer>;
export type AgentRole = "agent" | "library";

/** Text control frames the relay sends. Agents hear about the library; the library hears about agents leaving. */
export type RelayControl = { type: "peer"; present: boolean } | { type: "agent-left"; connectionId: string };

export type AgentRequest = { id: string; tool: string; args: Record<string, unknown> };
export type AgentResponse = { id: string; ok: true; result: unknown } | { id: string; ok: false; error: string };
/** One piece of a response too large for a single relay frame. Pieces arrive in order on one session. */
export type AgentResponseChunk = { id: string; chunk: number; chunks: number; data: string };
/** One piece of a request too large for a single relay frame, such as a file the agent saves. Same shape. */
export type AgentRequestChunk = AgentResponseChunk;

/** Keeps each sealed frame well under the relay's 1 MiB limit. */
export const RESPONSE_CHUNK_CHARACTERS = 512 * 1024;
const MAX_RESPONSE_CHUNKS = 64;
/** A request can carry a 100 MiB video as base64 (about 134 MiB of text) plus its arguments. */
export const MAX_REQUEST_CHUNKS = 320;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function randomBytes(length: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function concatBytes(...parts: Uint8Array[]): Bytes {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.byteLength, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string, expectedLength?: number): Bytes {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error("Invalid base64url text");
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  if (expectedLength !== undefined && bytes.byteLength !== expectedLength) throw new Error("Unexpected byte length");
  return bytes;
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function fromHex(text: string, expectedLength: number): Bytes {
  if (text.length !== expectedLength * 2 || !/^[0-9a-f]+$/.test(text)) throw new Error("Invalid hex text");
  return Uint8Array.from({ length: expectedLength }, (_, index) => parseInt(text.slice(index * 2, index * 2 + 2), 16));
}

export function newChannelId(): string {
  return toBase64Url(randomBytes(KEY_BYTES));
}

export function isChannelId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

/** WebSocket address of one side of a channel. */
export function channelSocketUrl(relayUrl: string, channelId: string, role: AgentRole): string {
  const url = new URL(`/v1/channels/${channelId}`, relayUrl);
  url.protocol = url.protocol === "http:" || url.protocol === "ws:" ? "ws:" : "wss:";
  url.searchParams.set("role", role);
  return url.href;
}

function isRelayUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash) return false;
    return url.protocol === "https:" || url.protocol === "wss:" ||
      ((url.protocol === "http:" || url.protocol === "ws:") && (url.hostname === "localhost" || url.hostname === "127.0.0.1"));
  } catch {
    return false;
  }
}

/**
 * A setup code: everything an agent needs to reach this library, made in Keepall and pasted into the agent's
 * config. It carries the relay, the app, the channel, and a 256-bit secret the pair key is derived from, so both
 * sides hold the key at once and no link round trip is needed. Treat it like an API key; Settings revokes it.
 */
export type SetupCode = { relayUrl: string; appOrigin: string; channelId: string; secret: Bytes };
const SETUP_CODE_PREFIX = "keepall_";

export function newSetupCode(relayUrl: string, appOrigin: string): SetupCode {
  return { relayUrl, appOrigin, channelId: newChannelId(), secret: randomBytes(KEY_BYTES) };
}

export function formatSetupCode(code: SetupCode): string {
  const body = JSON.stringify({ v: AGENT_PROTOCOL_VERSION, r: code.relayUrl, o: code.appOrigin, c: code.channelId, s: toBase64Url(code.secret) });
  return `${SETUP_CODE_PREFIX}${toBase64Url(encoder.encode(body))}`;
}

export function parseSetupCode(text: string): SetupCode | null {
  try {
    const trimmed = text.trim();
    if (!trimmed.startsWith(SETUP_CODE_PREFIX)) return null;
    const value = JSON.parse(decoder.decode(fromBase64Url(trimmed.slice(SETUP_CODE_PREFIX.length)))) as Record<string, unknown>;
    if (value.v !== AGENT_PROTOCOL_VERSION || typeof value.r !== "string" || !isRelayUrl(value.r) || !isChannelId(value.c) || typeof value.s !== "string" || typeof value.o !== "string") return null;
    const origin = new URL(value.o).origin;
    return { relayUrl: value.r, appOrigin: origin, channelId: value.c, secret: fromBase64Url(value.s, KEY_BYTES) };
  } catch {
    return null;
  }
}

/** The pair key both sides derive from a setup code. Bound to the channel, so a code can't be replayed on another. */
export async function setupCodePairKey(code: SetupCode): Promise<Bytes> {
  return hkdf(code.secret, fromBase64Url(code.channelId, KEY_BYTES), "keepall-agent-setup-code-v1", KEY_BYTES);
}

async function hkdf(ikm: Bytes, salt: Bytes, info: string, length: number): Promise<Bytes> {
  const base = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: encoder.encode(info) }, base, length * 8);
  return new Uint8Array(bits);
}

export function helloFrame(nonce: Bytes): Bytes {
  return concatBytes(Uint8Array.of(FRAME_HELLO), nonce);
}

export function readHello(frame: Uint8Array): Bytes | null {
  return frame[0] === FRAME_HELLO && frame.byteLength === 1 + NONCE_BYTES ? frame.slice(1) : null;
}

export function newSessionNonce(): Bytes {
  return randomBytes(NONCE_BYTES);
}

export type AgentSession = {
  seal(message: unknown): Promise<Bytes>;
  /** Rejects forged, replayed, reordered, or truncated frames. */
  open(frame: Uint8Array): Promise<unknown>;
};

/**
 * Fresh keys for each connection. Both sides contribute a nonce, so frames from an earlier connection
 * never decrypt in a later one, and each direction's counter can start at zero without reusing an IV.
 */
export async function createSession(pairKey: Bytes, role: AgentRole, agentNonce: Bytes, libraryNonce: Bytes): Promise<AgentSession> {
  const material = await hkdf(pairKey, concatBytes(agentNonce, libraryNonce), "keepall-agent-session-v1", KEY_BYTES * 2);
  const importKey = (bytes: Bytes) => crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  const [agentToLibrary, libraryToAgent] = await Promise.all([importKey(material.slice(0, KEY_BYTES)), importKey(material.slice(KEY_BYTES))]);
  const sendKey = role === "agent" ? agentToLibrary : libraryToAgent;
  const receiveKey = role === "agent" ? libraryToAgent : agentToLibrary;
  const sendDirection = role === "agent" ? 0 : 1;
  let sent = 0;
  let received = 0;

  function iv(counter: number) {
    const bytes = new Uint8Array(12);
    new DataView(bytes.buffer).setBigUint64(4, BigInt(counter));
    return bytes;
  }

  return {
    async seal(message) {
      const counter = sent;
      sent += 1;
      const header = new Uint8Array(1 + COUNTER_BYTES);
      header[0] = FRAME_SEALED;
      new DataView(header.buffer).setBigUint64(1, BigInt(counter));
      const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv(counter), additionalData: Uint8Array.of(FRAME_SEALED, sendDirection) },
        sendKey, encoder.encode(JSON.stringify(message)),
      );
      return concatBytes(header, new Uint8Array(ciphertext));
    },
    async open(frame) {
      if (frame[0] !== FRAME_SEALED || frame.byteLength < 1 + COUNTER_BYTES + 16) throw new Error("Not a sealed frame");
      const counter = Number(new DataView(frame.buffer, frame.byteOffset + 1, COUNTER_BYTES).getBigUint64(0));
      if (counter !== received) throw new Error("Out-of-order frame");
      const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv(counter), additionalData: Uint8Array.of(FRAME_SEALED, 1 - sendDirection) },
        receiveKey, frame.slice(1 + COUNTER_BYTES),
      );
      received += 1;
      return JSON.parse(decoder.decode(plaintext));
    },
  };
}

/** `requestId` is the agent's ID for this call. It stays the same when the agent re-sends after a reconnect. */
export type ToolHandler = (tool: string, args: Record<string, unknown>, requestId: string) => Promise<unknown>;

export type LibraryEndpoint = {
  /** Feed every relay message in arrival order. */
  receive(data: string | Uint8Array): Promise<void>;
};

/**
 * The library's side of a paired channel. Each agent connection gets its own session, keyed by the
 * relay's connection prefix. `send` gets complete frames, prefix included.
 */
export function createLibraryEndpoint(pairKey: Bytes, handle: ToolHandler, send: (frame: Bytes) => void): LibraryEndpoint {
  type Connection = { session: AgentSession; outbound: Promise<void>; requests: ReturnType<typeof createRequestAssembler> };
  const connections = new Map<string, Connection>();

  function reply(prefix: Bytes, connection: Connection, response: AgentResponse) {
    connection.outbound = connection.outbound.then(async () => {
      for (const message of responseMessages(response)) {
        if (connections.get(toHex(prefix)) !== connection) return;
        send(concatBytes(prefix, await connection.session.seal(message)));
      }
    }).catch(() => {});
  }

  return {
    async receive(data) {
      if (typeof data === "string") {
        const control = parseRelayControl(data);
        if (control?.type === "agent-left") connections.delete(control.connectionId);
        return;
      }
      const split = splitConnectionFrame(data);
      if (!split) return;
      const { prefix, frame } = split;
      const key = toHex(prefix);
      const agentNonce = readHello(frame);
      if (agentNonce) {
        const libraryNonce = newSessionNonce();
        connections.set(key, { session: await createSession(pairKey, "library", agentNonce, libraryNonce), outbound: Promise.resolve(), requests: createRequestAssembler() });
        send(concatBytes(prefix, helloFrame(libraryNonce)));
        return;
      }
      const connection = connections.get(key);
      if (!connection) return;
      let message: unknown;
      try {
        message = await connection.session.open(frame);
      } catch {
        // A forged or out-of-order frame ends this connection's session. The agent re-handshakes on its next connection.
        connections.delete(key);
        return;
      }
      // Large requests, like saved files, arrive in pieces; handle them once complete.
      const request = connection.requests.accept(message);
      if (!request) return;
      void handle(request.tool, request.args, request.id).then(
        (result) => reply(prefix, connection, { id: request.id, ok: true, result }),
        (error: unknown) => reply(prefix, connection, { id: request.id, ok: false, error: error instanceof Error ? error.message : "Keepall could not complete this request." }),
      );
    },
  };
}

/** Frames the library receives start with the relay's connection prefix. Replies must start with the same prefix. */
export function splitConnectionFrame(data: Uint8Array): { prefix: Bytes; frame: Bytes } | null {
  if (data.byteLength <= CONNECTION_ID_BYTES) return null;
  return { prefix: data.slice(0, CONNECTION_ID_BYTES), frame: data.slice(CONNECTION_ID_BYTES) };
}

/** The messages that carry one response: itself when small, otherwise ordered chunks of its JSON. */
export function responseMessages(response: AgentResponse, chunkCharacters = RESPONSE_CHUNK_CHARACTERS): Array<AgentResponse | AgentResponseChunk> {
  const body = JSON.stringify(response);
  if (body.length <= chunkCharacters) return [response];
  const chunks = Math.ceil(body.length / chunkCharacters);
  if (chunks > MAX_RESPONSE_CHUNKS) {
    return [{ id: response.id, ok: false, error: "This answer is too large to send. Ask for fewer images or items." }];
  }
  return Array.from({ length: chunks }, (_, chunk) => ({ id: response.id, chunk, chunks, data: body.slice(chunk * chunkCharacters, (chunk + 1) * chunkCharacters) }));
}

function isChunk(value: unknown, maxChunks: number): value is AgentResponseChunk {
  if (!value || typeof value !== "object") return false;
  const chunk = value as Record<string, unknown>;
  return typeof chunk.id === "string" && chunk.id.length <= 100 && Number.isInteger(chunk.chunk) && Number.isInteger(chunk.chunks) && typeof chunk.data === "string" &&
    (chunk.chunks as number) > 1 && (chunk.chunks as number) <= maxChunks && (chunk.chunk as number) >= 0 && (chunk.chunk as number) < (chunk.chunks as number);
}

/** The messages that carry one request: itself when small, otherwise ordered chunks of its JSON. */
export function requestMessages(request: AgentRequest, chunkCharacters = RESPONSE_CHUNK_CHARACTERS): Array<AgentRequest | AgentRequestChunk> {
  const body = JSON.stringify(request);
  if (body.length <= chunkCharacters) return [request];
  const chunks = Math.ceil(body.length / chunkCharacters);
  if (chunks > MAX_REQUEST_CHUNKS) throw new Error("This request is too large to send. Keepall takes files up to 100 MB.");
  return Array.from({ length: chunks }, (_, chunk) => ({ id: request.id, chunk, chunks, data: body.slice(chunk * chunkCharacters, (chunk + 1) * chunkCharacters) }));
}

/** Rebuilds chunked messages that arrive in order on one session; anything out of order starts that message over. */
function createAssembler<T>(maxChunks: number, whole: (value: unknown) => value is T, idOf: (value: T) => string) {
  const partial = new Map<string, string[]>();
  return {
    accept(message: unknown): T | null {
      if (whole(message)) return message;
      if (!isChunk(message, maxChunks)) return null;
      const parts = partial.get(message.id) ?? [];
      if (message.chunk !== parts.length) {
        partial.delete(message.id);
        return null;
      }
      parts.push(message.data);
      if (parts.length < message.chunks) {
        partial.set(message.id, parts);
        return null;
      }
      partial.delete(message.id);
      let value: unknown;
      try {
        value = JSON.parse(parts.join(""));
      } catch {
        return null;
      }
      return whole(value) && idOf(value) === message.id ? value : null;
    },
    forget(id: string) {
      partial.delete(id);
    },
  };
}

/** Rebuilds chunked requests on the library side. */
export function createRequestAssembler() {
  return createAssembler(MAX_REQUEST_CHUNKS, isAgentRequest, (request) => request.id);
}

/** Rebuilds chunked responses. `accept` returns a complete response, or null while one is still arriving. */
export function createResponseAssembler() {
  return createAssembler(MAX_RESPONSE_CHUNKS, isAgentResponse, (response) => response.id);
}

export function parseRelayControl(text: string): RelayControl | null {
  try {
    const value = JSON.parse(text) as Record<string, unknown>;
    if (value.type === "peer" && typeof value.present === "boolean") return { type: "peer", present: value.present };
    if (value.type === "agent-left" && typeof value.connectionId === "string") return { type: "agent-left", connectionId: value.connectionId };
  } catch {
    // Not a control frame.
  }
  return null;
}

export function isAgentRequest(value: unknown): value is AgentRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  return typeof request.id === "string" && request.id.length <= 100 && typeof request.tool === "string" && request.tool.length <= 100 &&
    !!request.args && typeof request.args === "object" && !Array.isArray(request.args);
}

export function isAgentResponse(value: unknown): value is AgentResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  return typeof response.id === "string" && (response.ok === true || (response.ok === false && typeof response.error === "string"));
}
