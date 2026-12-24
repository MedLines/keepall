"use client";

import { useCallback, useEffect, useState } from "react";
import type { AgentAccess } from "@/domain/agent-changes";
import {
  AGENT_CHANGES_CHANNEL, listAgentChanges, listOpenProposals, rejectAgentProposal, undoAgentChange,
} from "@/persistence/agent-changes";
import { AGENT_PAIRINGS_CHANNEL, deleteAgentPairing, listAgentPairings, pairingAccess, setAgentPairingAccess } from "@/persistence/agent-pairings";
import { agentDisplayName, digestChanges } from "@/domain/agent-review";
import { nameIndex } from "@/domain/agent-tools";
import type { AgentChangeEntry, KeptNote } from "@/persistence/agent-changes";
import { listCollections } from "@/persistence/collections";
import { listTags } from "@/persistence/tags";
import { AgentsPanel, type ActivityView, type AgentsPanelProps } from "./agents-panel";
import { agentRelayUrl, mcpCommand } from "./agent-setup-config";
import { ConnectAgentPanel, type ConnectAgentPanelProps } from "./connect-agent-panel";
import { SETUP_AGENT_NAMES, setupInstructions, type SetupAgent } from "@/domain/agent-setup";
import { createSetupPairing } from "@/persistence/agent-pairings";
import { wakeExtensionBridge } from "../../extension-wake";
import { useTranslations } from "@/i18n/use-translations";
import { useAgentText } from "../../agent-text";
import { trackEvent } from "../../product-analytics";

type Data = Pick<AgentsPanelProps, "proposals" | "activities" | "pairings">;
const EMPTY: Data = { proposals: [], activities: [], pairings: [] };

/**
 * Groups journal entries the way they happened: every item applied in one review is one activity, and each agent
 * call that applied directly is its own. Entries arrive newest first.
 */
function activities(entries: readonly AgentChangeEntry[], names: ReturnType<typeof nameIndex>): ActivityView[] {
  const groups = new Map<string, AgentChangeEntry[]>();
  for (const entry of entries) {
    const key = entry.proposalId ?? entry.id;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups].map(([key, group]) => {
    const oldestFirst = [...group].reverse();
    const owner = new Map<string, AgentChangeEntry>();
    for (const entry of oldestFirst) for (const record of entry.records) if (record.table === "items") owner.set(record.id, entry);
    const digest = digestChanges(oldestFirst.map((entry) => entry.records), names);
    const undone = group.filter((entry) => entry.undoneAt);
    return {
      id: key,
      agentName: group[0].agentName,
      createdAt: group[0].createdAt,
      summary: digest.summary,
      items: digest.items.map(({ item, changes }) => {
        const entry = owner.get(item.id)!;
        return { item, changes, entryId: entry.id, undone: !!entry.undoneAt, alone: entry.records.filter((record) => record.table === "items").length === 1 };
      }),
      undoable: group.filter((entry) => !entry.undoneAt).map((entry) => entry.id),
      undoneAt: undone.length === group.length ? Math.max(...undone.map((entry) => entry.undoneAt!)) : undefined,
      undoKept: group.flatMap((entry): KeptNote[] => entry.undoKeptNotes ?? entry.undoKept ?? []),
    };
  });
}

async function load(): Promise<Data> {
  const [proposals, changes, pairings, tags, collections] = await Promise.all([listOpenProposals(), listAgentChanges(80), listAgentPairings(), listTags(), listCollections()]);
  return {
    proposals: proposals.map(({ id, agentName, createdAt, requests }) => ({ id, agentName, createdAt, requests: requests.map(({ id: requestId, text, summary }) => ({ id: requestId, summary: summary ?? text })) })),
    activities: activities(changes, nameIndex(tags, collections)),
    pairings: pairings.map((pairing) => ({ id: pairing.id, agentName: pairing.agentName, createdAt: pairing.createdAt, lastUsedAt: pairing.lastUsedAt, access: pairingAccess(pairing) })),
  };
}

function announcePairings() {
  const channel = new BroadcastChannel(AGENT_PAIRINGS_CHANNEL);
  channel.postMessage("changed");
  channel.close();
}

export function AgentsSettings() {
  const [data, setData] = useState<Data>(EMPTY);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<AgentsPanelProps["status"]>(null);
  const [now, setNow] = useState(() => Date.now());
  const [setupAgent, setSetupAgent] = useState<SetupAgent>("claude-code");
  const [setupAccess, setSetupAccess] = useState<AgentAccess>("suggest");
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [created, setCreated] = useState<ConnectAgentPanelProps["created"]>(null);
  const [relayUrl, setRelayUrl] = useState<string | null>(null);
  const t = useTranslations("AgentsSettings");
  const text = useAgentText();

  const show = useCallback((next: Data | null) => {
    if (next) setData(next);
    setNow(Date.now());
  }, []);
  const refresh = useCallback(() => load().catch(() => null).then(show), [show]);

  useEffect(() => {
    // Suggestions arrive from the agent host in another context; both channels mean "reload".
    const channels = [AGENT_CHANGES_CHANNEL, AGENT_PAIRINGS_CHANNEL].map((name) => new BroadcastChannel(name));
    for (const channel of channels) channel.onmessage = () => void refresh();
    load().catch(() => null).then(show);
    // The relay depends on this page's address, which only the browser knows.
    queueMicrotask(() => setRelayUrl(agentRelayUrl()));
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      for (const channel of channels) channel.close();
      window.clearInterval(timer);
    };
  }, [refresh, show]);

  async function run(id: string, action: () => Promise<AgentsPanelProps["status"]>) {
    setBusy(id);
    try {
      setStatus(await action());
    } catch (error) {
      setStatus({ text: text.error(error, t("actionFailed")) });
    } finally {
      setBusy(null);
      await refresh();
    }
  }

  async function createSetup() {
    if (!relayUrl) return;
    setSetupBusy(true);
    setSetupError(null);
    try {
      const agentName = setupAgent === "other" ? "Agent" : SETUP_AGENT_NAMES[setupAgent];
      const pairing = await createSetupPairing({ agentName, access: setupAccess, relayUrl, appOrigin: window.location.origin });
      announcePairings();
      void wakeExtensionBridge();
      setCreated({ agentName, instructions: setupInstructions(setupAgent, mcpCommand(), pairing.setupCode!) });
      trackEvent("agent_connected", { access: setupAccess });
    } catch {
      setSetupError(t("setupError"));
    } finally {
      setSetupBusy(false);
      await refresh();
    }
  }

  return (
    <AgentsPanel
      connect={
        <ConnectAgentPanel available={!!relayUrl} agent={setupAgent} access={setupAccess} busy={setupBusy} created={created} error={setupError}
          onAgent={setSetupAgent} onAccess={setSetupAccess} onCreate={() => void createSetup()} onReset={() => setCreated(null)} />
      }
      {...data}
      busy={busy}
      status={status}
      now={now}
      onUndo={(changeIds, key) => void run(key, async () => {
        const kept: KeptNote[] = [];
        // Newest first, so each undo restores the state the next older change left.
        for (const changeId of changeIds) kept.push(...(await undoAgentChange(changeId)).keptNotes);
        return { text: kept.length ? t("undoneExceptEdits") : t("undone"), details: kept };
      })}
      onAccess={(pairingId, access: AgentAccess) => {
        // Show the choice at once; the refresh after saving confirms it.
        setData((current) => ({ ...current, pairings: current.pairings.map((pairing) => (pairing.id === pairingId ? { ...pairing, access } : pairing)) }));
        void run(pairingId, async () => {
          await setAgentPairingAccess(pairingId, access);
          return null;
        });
      }}
      onDisconnect={(pairingId) => void run(pairingId, async () => {
        const name = data.pairings.find((pairing) => pairing.id === pairingId)?.agentName ?? t("theAgent");
        await deleteAgentPairing(pairingId);
        for (const proposal of await listOpenProposals()) {
          if (proposal.pairingId === pairingId) await rejectAgentProposal(proposal.id);
        }
        announcePairings();
        return { text: t("disconnected", { agent: agentDisplayName(name) }) };
      })}
    />
  );
}
