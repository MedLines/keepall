import { readFile, rm } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fromBase64Url, isChannelId, parseSetupCode, setupCodePairKey, type Bytes } from "../../../src/domain/agent-protocol.ts";

export type Pairing = { relayUrl: string; appOrigin: string; channelId: string; pairKey: Bytes };

// The published build fills in the production default (see build.mjs); running from source uses local development.
const appOrigin = () => process.env.KEEPALL_APP_ORIGIN ?? process.env.KEEPALL_DEFAULT_APP_ORIGIN ?? "http://localhost:3000";

/** What an agent with no setup tells its user. Connecting always starts in Keepall, so there is nothing to approve here. */
export function connectInstructions() {
  const settings = new URL("/settings#agents-connect-heading", appOrigin()).href;
  return `Keepall isn't connected to this agent yet. Ask the user to open ${settings} in the browser that has their Keepall library, choose this agent and what it can do, and select Create setup. Keepall then shows a command or config entry that contains a setup code. The user pastes it where Keepall says, replacing any keepall entry that's already there, and restarts the agent. The setup code is a key to the library, so it shouldn't be shared.`;
}

export function configPath() {
  if (process.env.KEEPALL_AGENT_CONFIG) return process.env.KEEPALL_AGENT_CONFIG;
  const base = process.platform === "win32"
    ? process.env.APPDATA ?? path.join(homedir(), "AppData", "Roaming")
    : process.env.XDG_CONFIG_HOME ?? path.join(homedir(), ".config");
  return path.join(base, "keepall", "agent.json");
}

/** A setup code from `--code <code>` or KEEPALL_CODE. Made in Keepall under Settings, Agents. */
export function setupCodeText(argv: readonly string[] = process.argv): string | undefined {
  const index = argv.indexOf("--code");
  return (index >= 0 ? argv[index + 1] : undefined) ?? process.env.KEEPALL_CODE;
}

/** Command-line arguments with the setup code taken out, so commands still parse. */
export function commandArgs(argv: readonly string[] = process.argv): string[] {
  const args = argv.slice(2);
  const index = args.indexOf("--code");
  if (index >= 0) args.splice(index, 2);
  return args;
}

/**
 * This agent's connection: its setup code, or the pairing file that connect links wrote up to version 1.1.1. The file
 * is only read now, so agents connected that way stay connected.
 */
export async function loadPairing(): Promise<Pairing | null> {
  const codeText = setupCodeText();
  if (codeText) {
    const code = parseSetupCode(codeText);
    if (!code) throw new Error("That Keepall setup code isn't valid. Copy it again from Keepall: Settings, Agents.");
    return { relayUrl: code.relayUrl, appOrigin: code.appOrigin, channelId: code.channelId, pairKey: await setupCodePairKey(code) };
  }
  let text: string;
  try {
    text = await readFile(configPath(), "utf8");
  } catch {
    return null;
  }
  const value = JSON.parse(text) as Record<string, unknown>;
  if (value.version !== 1 || typeof value.relayUrl !== "string" || typeof value.appOrigin !== "string" ||
      !isChannelId(value.channelId) || typeof value.pairKey !== "string") {
    throw new Error(`Keepall pairing file is damaged: ${configPath()}. Delete it, then create a new setup in Keepall: Settings, Agents.`);
  }
  return { relayUrl: value.relayUrl, appOrigin: value.appOrigin, channelId: value.channelId, pairKey: fromBase64Url(value.pairKey, 32) };
}

export async function deletePairing() {
  await rm(configPath(), { force: true });
}
