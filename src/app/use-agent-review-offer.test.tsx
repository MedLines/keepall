import { renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { AgentProposal } from "@/persistence/agent-changes";
import { useAgentReviewOffer } from "./use-agent-review-offer";

const read = vi.hoisted(() => ({ finish: undefined as ((proposals: AgentProposal[]) => void) | undefined }));

vi.mock("@/persistence/agent-changes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/persistence/agent-changes")>()),
  listOpenProposals: () => new Promise<AgentProposal[]>((resolve) => { read.finish = resolve; }),
}));

afterEach(() => vi.unstubAllGlobals());

// React reads `window.event` on every state update, so an update that lands after the test environment
// is torn down throws as an unhandled rejection. Removing `window` stands in for that teardown.
test("drops a read that finishes after the shell unmounts", async () => {
  const { unmount } = renderHook(() => useAgentReviewOffer());
  expect(read.finish).toBeDefined();
  unmount();
  vi.stubGlobal("window", undefined);
  read.finish!([]);
  await new Promise((resolve) => setImmediate(resolve));
});
