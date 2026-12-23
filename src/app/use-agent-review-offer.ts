"use client";

import { useEffect, useState } from "react";
import { agentDisplayName } from "@/domain/agent-review";
import { AGENT_CHANGES_CHANNEL, listOpenProposals } from "@/persistence/agent-changes";
import { cleanUpReviewedFiles } from "@/persistence/agent-files";
import { useLibraryFixture } from "./library-fixture";

/** Links from before the review page existed opened the review in the library; they now lead to /review. */
export const AGENT_REVIEW_PARAM = "agent-review";

export type AgentReviewOffer = { agentName: string; items: number };

export async function readAgentReviewOffer(): Promise<AgentReviewOffer | null> {
  const [proposal] = await listOpenProposals();
  if (!proposal) return null;
  const items = new Set(proposal.requests.flatMap((entry) => ("itemIds" in entry.request ? entry.request.itemIds : entry.request.kind === "note" ? [entry.request.itemId] : [])));
  const decided = new Set(proposal.decidedItems ?? []);
  return { agentName: agentDisplayName(proposal.agentName), items: [...items].filter((id) => !decided.has(id)).length || 1 };
}

/** Whether an agent's suggestions wait for review, kept current as agents suggest more and reviews finish. */
export function useAgentReviewOffer() {
  const [offer, setOffer] = useState<AgentReviewOffer | null>(null);
  const fixture = useLibraryFixture() !== null;

  useEffect(() => {
    if (fixture) return;
    if (new URLSearchParams(window.location.search).has(AGENT_REVIEW_PARAM)) {
      window.location.replace("/review");
      return;
    }
    // A read can still be in flight when the shell unmounts; its answer is dropped.
    let mounted = true;
    const refresh = () => void readAgentReviewOffer().then((next) => {
      if (mounted) setOffer(next);
    }, () => {});
    refresh();
    // Files a review left behind when its tab was closed or crashed.
    void cleanUpReviewedFiles();
    const channel = new BroadcastChannel(AGENT_CHANGES_CHANNEL);
    channel.onmessage = refresh;
    return () => {
      mounted = false;
      channel.close();
    };
  }, [fixture]);

  return { offer };
}
