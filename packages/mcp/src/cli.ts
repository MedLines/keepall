#!/usr/bin/env node
import { commandArgs, deletePairing, loadPairing, connectInstructions } from "./config.ts";
import { LibraryClient } from "./library-client.ts";
import { prepareToolArgs } from "./files.ts";
import { runServer } from "./server.ts";
import { INSTRUCTIONS, toolContent, TOOLS } from "./tools.ts";

const [command, ...rest] = commandArgs();

async function main() {
  if (!command) {
    runServer();
    return;
  }
  if (command === "pair") {
    // Printed a link to approve up to version 1.1.1.
    console.log(connectInstructions());
    return;
  }
  if (command === "unpair") {
    await deletePairing();
    console.log("Removed this computer's Keepall pairing. Remove the agent in Keepall Settings too.");
    return;
  }
  if (command === "tools") {
    // The same tools the MCP server offers, for agents that call a CLI instead of MCP.
    console.log(`${INSTRUCTIONS}\n`);
    for (const tool of TOOLS) console.log(`${tool.name}: ${tool.description}\n  arguments: ${JSON.stringify(tool.inputSchema.properties)}\n`);
    console.log("Call one with: keepall-mcp call <tool> '<JSON arguments>'");
    return;
  }
  if (command === "search" || command === "call") {
    const [tool, json = "{}"] = command === "search" ? ["search_items", JSON.stringify({ query: rest.join(" ") })] : rest;
    if (!tool || !TOOLS.some((entry) => entry.name === tool)) throw new Error(`Unknown tool: ${tool ?? "(none)"}. Run keepall-mcp tools to list them.`);
    let args: Record<string, unknown>;
    try {
      args = JSON.parse(json) as Record<string, unknown>;
    } catch {
      throw new Error(`The arguments must be JSON, for example '{"query": "typography"}'.`);
    }
    const pairing = await loadPairing();
    if (!pairing) throw new Error(`${connectInstructions()} To use this command line, add --code with that setup code, or set KEEPALL_CODE.`);
    const client = new LibraryClient(pairing);
    try {
      const content = toolContent(await client.call(tool, await prepareToolArgs(tool, args)));
      // Images can't print to a terminal; name them so the agent knows they exist.
      console.log(content.map((block) => (block.type === "text" ? block.text : `[image: ${block.mimeType}, ${Math.round(block.data.length * 0.75 / 1024)} KB]`)).join("\n"));
    } finally {
      client.close();
    }
    return;
  }
  throw new Error(`Unknown command: ${command}. Use pair, unpair, tools, call, or search, or no command to run the MCP server.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
