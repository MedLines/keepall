import { createInterface } from "node:readline";
import { loadPairing, connectInstructions, type Pairing } from "./config.ts";
import { LibraryClient } from "./library-client.ts";
import { prepareToolArgs } from "./files.ts";
import { INSTRUCTIONS, toolContent, TOOLS } from "./tools.ts";

// The published build fills in the package version (see build.mjs).
const SERVER_VERSION = process.env.KEEPALL_PACKAGE_VERSION ?? "0.0.0";
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
type JsonRpcMessage = { jsonrpc: "2.0"; id?: string | number | null; method?: string; params?: Record<string, unknown> };

function text(value: string, isError = false) {
  return { content: [{ type: "text", text: value }], ...(isError ? { isError: true } : {}) };
}

export function runServer() {
  let pairing: Pairing | null | undefined;
  let client: LibraryClient | undefined;

  function send(message: Record<string, unknown>) {
    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  }

  async function callTool(name: string, args: Record<string, unknown>) {
    if (!TOOLS.some((tool) => tool.name === name)) return text(`Unknown tool: ${name}`, true);
    try {
      pairing ??= await loadPairing();
    } catch (error) {
      return text(error instanceof Error ? error.message : String(error), true);
    }
    if (!pairing) return text(connectInstructions(), true);
    client ??= new LibraryClient(pairing);
    try {
      // save_file reads its files here, then sends their bytes.
      return { content: toolContent(await client.call(name, await prepareToolArgs(name, args))) };
    } catch (error) {
      return text(error instanceof Error ? error.message : String(error), true);
    }
  }

  async function handle(message: JsonRpcMessage) {
    const { id, method, params = {} } = message;
    if (id === undefined || id === null) return;
    switch (method) {
      case "initialize": {
        const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
        send({ id, result: {
          protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
          capabilities: { tools: {} },
          serverInfo: { name: "keepall", title: "Keepall", version: SERVER_VERSION },
          instructions: INSTRUCTIONS,
        } });
        return;
      }
      case "ping":
        send({ id, result: {} });
        return;
      case "tools/list":
        send({ id, result: { tools: TOOLS } });
        return;
      case "tools/call": {
        const args = params.arguments && typeof params.arguments === "object" ? params.arguments as Record<string, unknown> : {};
        send({ id, result: await callTool(String(params.name), args) });
        return;
      }
      default:
        send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  }

  const lines = createInterface({ input: process.stdin });
  lines.on("line", (line) => {
    if (!line.trim()) return;
    let message: JsonRpcMessage;
    try {
      message = JSON.parse(line) as JsonRpcMessage;
    } catch {
      send({ id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    handle(message).catch((error: unknown) => {
      if (message.id !== undefined && message.id !== null) send({ id: message.id, error: { code: -32603, message: error instanceof Error ? error.message : String(error) } });
    });
  });
  lines.on("close", () => {
    client?.close();
    process.exit(0);
  });
}
