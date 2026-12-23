import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import * as pairings from "@/persistence/agent-pairings";
import { AgentsSettings } from "./agents-settings";

const analytics = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock("../../product-analytics", () => analytics);
vi.mock("@/persistence/agent-pairings", { spy: true });

beforeEach(() => {
  analytics.trackEvent.mockClear();
  // jsdom has no layout, so it doesn't implement scrolling.
  Element.prototype.scrollIntoView = vi.fn();
});

async function createSetup(access: RegExp) {
  const connect = await screen.findByRole("region", { name: "Connect an agent" });
  fireEvent.click(await within(connect).findByRole("radio", { name: access }));
  fireEvent.click(within(connect).getByRole("button", { name: "Create setup" }));
}

test("counts each created setup once, with its access level and nothing else", async () => {
  render(<AgentsSettings />);
  await createSetup(/Read only/);
  expect(await screen.findByText(/--code keepall_/)).toBeInTheDocument();
  expect(analytics.trackEvent.mock.calls).toEqual([["agent_connected", { access: "read" }]]);

  // Changing what a connected agent can do isn't a new connection.
  const agent = await screen.findByRole("article", { name: "Claude Code" });
  fireEvent.click(within(agent).getByRole("radio", { name: /Make changes/ }));
  await waitFor(async () => expect((await pairings.listAgentPairings()).map((pairing) => pairing.access)).toEqual(["change"]));
  expect(analytics.trackEvent).toHaveBeenCalledTimes(1);
});

test("counts nothing when the setup can't be created", async () => {
  vi.mocked(pairings.createSetupPairing).mockRejectedValueOnce(new Error("Storage is full"));
  render(<AgentsSettings />);
  await createSetup(/Suggest changes/);
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(await pairings.listAgentPairings()).toEqual([]);
  expect(analytics.trackEvent).not.toHaveBeenCalled();
});
