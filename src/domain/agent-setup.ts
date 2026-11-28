// The exact thing to paste for each agent, built from a setup code. Pure strings, so each format is tested. What to
// do with it, in words, is interface text: Settings reads it from the message catalogue by `agent`.

export const SETUP_AGENTS = ["claude-code", "codex", "opencode", "claude-desktop", "other"] as const;
export type SetupAgent = typeof SETUP_AGENTS[number];

export const SETUP_AGENT_NAMES: Record<SetupAgent, string> = {
  "claude-code": "Claude Code", codex: "Codex", opencode: "OpenCode", "claude-desktop": "Claude Desktop", other: "Another agent",
};

/** File and folder names the setup steps mention. Translations keep them as they are. */
export const SETUP_PATHS = {
  opencodeConfig: "opencode.json",
  opencodeFolder: "~/.config/opencode",
  claudeDesktopConfig: "claude_desktop_config.json",
} as const;

/** The default launcher. Development builds can point at a local checkout instead. */
export const DEFAULT_MCP_COMMAND = ["npx", "-y", "@keepall/mcp@1"];

export type SetupInstructions = {
  /** Whose steps go around `text`: where to paste it, and what to do after. */
  agent: SetupAgent;
  text: string;
  format: "shell" | "json";
};

function json(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function setupInstructions(agent: SetupAgent, command: readonly string[], code: string): SetupInstructions {
  const launch = [...command, "--code", code];
  switch (agent) {
    case "claude-code":
      return { agent, text: `claude mcp add -s user keepall -- ${launch.join(" ")}`, format: "shell" };
    case "codex":
      return { agent, text: `codex mcp add keepall -- ${launch.join(" ")}`, format: "shell" };
    case "opencode":
      return { agent, text: json({ $schema: "https://opencode.ai/config.json", mcp: { keepall: { type: "local", command: launch, enabled: true } } }), format: "json" };
    case "claude-desktop":
      return { agent, text: json({ mcpServers: { keepall: { command: launch[0], args: launch.slice(1) } } }), format: "json" };
    case "other":
      return { agent, text: launch.join(" "), format: "shell" };
  }
}
