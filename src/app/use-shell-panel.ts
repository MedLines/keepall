"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { readShellPanelOpen, writeShellPanelOpen } from "./shell-styles";
import { useShellMobile } from "./use-shell-mobile";

function subscribePanelPreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const panelServerSnapshot = () => null;

/**
 * Whether the library's navigation is open. On desktop it is the sidebar, saved across visits. On a phone it is the
 * drawer, which keeps its own state: it opens only when asked, never touches the saved desktop setting, and closes
 * whenever the layout switches between the two.
 */
export function useShellPanel(): { panelOpen: boolean; panelReady: boolean; onPanelOpenChange: (open: boolean) => void } {
  const [panelPreference, setPanelPreference] = useState<boolean | null>(null);
  const storedPanelPreference = useSyncExternalStore(subscribePanelPreference, readShellPanelOpen, panelServerSnapshot);
  const shellMobile = useShellMobile();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerLayout, setDrawerLayout] = useState(shellMobile);
  if (drawerLayout !== shellMobile) {
    setDrawerLayout(shellMobile);
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (panelPreference !== null) writeShellPanelOpen(panelPreference);
  }, [panelPreference]);

  return {
    panelOpen: shellMobile ? drawerOpen : panelPreference ?? storedPanelPreference ?? true,
    /** The desktop sidebar's state is known (set this visit or read from storage), so it may animate. */
    panelReady: panelPreference !== null || storedPanelPreference !== null,
    onPanelOpenChange: shellMobile ? setDrawerOpen : setPanelPreference,
  };
}
