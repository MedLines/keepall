import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb } from "@/persistence/db";
import { ConnectAgent } from "./connect-agent";

/** A link as @keepall/mcp 1.1.1 and earlier print it. */
const OLD_LINK = `#${new URLSearchParams({
  v: "1", relay: "https://relay.example", c: "A".repeat(43), k: "B".repeat(43), s: "C".repeat(22), n: "Claude Code",
})}`;
const openSocket = vi.fn();

beforeEach(() => {
  vi.stubGlobal("WebSocket", class { constructor(url: string) { openSocket(url); } });
  history.replaceState(null, "", `/connect${OLD_LINK}`);
});
afterEach(() => {
  vi.unstubAllGlobals();
  openSocket.mockClear();
  history.replaceState(null, "", "/");
});

test("an old connect link only explains where connecting starts now", async () => {
  render(<ConnectAgent />);
  expect(await screen.findByRole("heading", { name: "Connecting now starts in Keepall" })).toBeInTheDocument();
  expect(screen.getByText(/nothing was shared/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open Agents settings" })).toHaveAttribute("href", "/settings#agents-connect-heading");
  // Nothing on the page approves the link or repeats what it says about itself.
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("radio")).toBeNull();
  expect(document.body).not.toHaveTextContent("Claude Code");
});

test("an old connect link leaves the address bar, stores no pairing and opens no connection", async () => {
  render(<ConnectAgent />);
  await screen.findByRole("link", { name: "Open Agents settings" });
  expect(location.pathname).toBe("/connect");
  expect(location.hash).toBe("");
  expect(await getDb().agentPairings.count()).toBe(0);
  expect(openSocket).not.toHaveBeenCalled();
});
