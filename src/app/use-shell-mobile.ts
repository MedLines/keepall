"use client";

import { useSyncExternalStore } from "react";

const MOBILE_SHELL_QUERY = "(max-width: 767px)";

// One media query and one listener for every caller, so the library and its shell see the phone layout change in
// the same render: the shell's drawer and the library's panel state never disagree for a frame.
let media: MediaQueryList | null = null;
const listeners = new Set<() => void>();

function shellMedia(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  // Held only while someone listens; otherwise read afresh.
  if (!media || listeners.size === 0) media = window.matchMedia(MOBILE_SHELL_QUERY);
  return media;
}

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  const query = shellMedia();
  if (!query) return () => {};
  if (listeners.size === 0) query.addEventListener("change", notify);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) query.removeEventListener("change", notify);
  };
}

function getSnapshot(): boolean {
  return shellMedia()?.matches ?? false;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useShellMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function isShellMobileViewport(): boolean {
  return getSnapshot();
}
