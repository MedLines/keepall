import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";

/** An editor with unsaved changes. `ask` opens its discard question, or returns false when it can't be left now. */
type Editor = { ask: () => boolean };

/** The parts of the Navigation API used here; TypeScript's DOM types don't have it yet. */
type HistoryEntry = { key: string };
type NavigationApi = {
  currentEntry: HistoryEntry | null;
  traverseTo: (key: string) => { committed: Promise<unknown>; finished: Promise<unknown> };
  addEventListener: (type: "currententrychange", listener: (event: Event) => void) => void;
  removeEventListener: (type: "currententrychange", listener: (event: Event) => void) => void;
};

/** Editors with unsaved changes, the most recent last: it is the one on top, so it is asked first. */
const editors: Editor[] = [];
/** The history entry the editors are on. */
let home: { key: string | undefined; href: string; state: unknown } | null = null;
/** The entry Back was heading for. Undefined without the Navigation API, where it is always one step back. */
let destination: string | undefined;
/** A question is open because of Back, so discarding also goes back. */
let backAsked = false;
/** The number of the latest trip back to `home`, and whether it is still under way. */
let trip = 0;
let returning = false;
let leaveOnReturn = false;

function navigationApi(): NavigationApi | undefined {
  return (window as unknown as { navigation?: NavigationApi }).navigation;
}

function rememberHome() {
  home = { key: navigationApi()?.currentEntry?.key, href: window.location.href, state: window.history.state };
}

function onEntryChange(event: Event) {
  // A push or replace moves the page itself. A traversal is Back or Forward, which holdPageOnBack answers.
  if ((event as Event & { navigationType?: string | null }).navigationType !== "traverse" && !returning) rememberHome();
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  // Browsers from before 2023 only ask when returnValue is set.
  event.returnValue = true;
}

/** Listens only while an editor has unsaved changes. */
function updateListeners() {
  const dirty = editors.length > 0;
  if (dirty) {
    window.addEventListener("beforeunload", onBeforeUnload);
    navigationApi()?.addEventListener("currententrychange", onEntryChange);
  } else {
    window.removeEventListener("beforeunload", onBeforeUnload);
    navigationApi()?.removeEventListener("currententrychange", onEntryChange);
  }
}

/**
 * The browser has already moved when it reports Back, and the move can't be refused. So nothing else hears about it,
 * the page stays as it is, and the history goes back to the entry the page belongs to.
 *
 * ItemNavigationHistory calls this first thing, because it subscribes before Next's router and the library do. A
 * listener added here would come after theirs: Chromium runs a window's listeners in the order they were added, even
 * capturing ones. Returns true when the event was dealt with.
 */
export function holdPageOnBack(event: PopStateEvent): boolean {
  if (editors.length === 0 && !returning) return false;
  const key = navigationApi()?.currentEntry?.key;
  if (key !== undefined && key === home?.key) {
    if (!returning) return false;
    event.stopImmediatePropagation();
    window.setTimeout(endTrip, 0, trip);
    return true;
  }
  if (editors.length === 0) return false;
  event.stopImmediatePropagation();
  destination = key;
  leaveOnReturn = false;
  returnHome();
  backAsked = editors.at(-1)!.ask();
  return true;
}

function returnHome() {
  const navigation = navigationApi();
  if (!home) return;
  if (!navigation || home.key === undefined) {
    // One step above wherever Back or Forward landed, so going back from here reaches that entry.
    window.history.pushState(home.state, "", home.href);
    return;
  }
  const current = ++trip;
  returning = true;
  const { committed, finished } = navigation.traverseTo(home.key);
  finished.catch(() => {});
  // Arriving ends the trip in holdPageOnBack, since Firefox can leave `committed` pending after two quick Backs. This
  // ends one that is refused. The wait lets the trip's own popstate, which comes in the same task, go first.
  void committed.catch(() => {}).then(() => window.setTimeout(endTrip, 0, current));
}

/** A second Back during a trip replaces it with a new one, so only the latest trip ends here. */
function endTrip(ended: number) {
  if (ended !== trip || !returning) return;
  returning = false;
  if (leaveOnReturn) leave();
}

function leave() {
  leaveOnReturn = returning;
  if (returning) return;
  const navigation = navigationApi();
  if (!navigation || destination === undefined) {
    window.history.back();
    return;
  }
  const { committed, finished } = navigation.traverseTo(destination);
  committed.catch(() => {});
  finished.catch(() => {});
}

function add(editor: Editor) {
  if (editors.length === 0 && !returning) rememberHome();
  editors.push(editor);
  updateListeners();
}

function remove(editor: Editor) {
  const index = editors.indexOf(editor);
  if (index === -1) return;
  editors.splice(index, 1);
  updateListeners();
}

/** Asks before a reload or closed tab cuts work short, such as a save. Back is left alone: the work goes on without its page. */
export function useReloadWarning(working: boolean) {
  useEffect(() => {
    if (!working) return;
    // Its own listener: removing a shared one would also remove the editors'.
    const ask = (event: BeforeUnloadEvent) => onBeforeUnload(event);
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [working]);
}

/**
 * Asks before Back, Forward, a reload or a closed tab drops an editor's unsaved changes. It adds nothing to the page
 * or its history while `dirty` is false. `ask` opens the editor's own question and returns true, or returns false to
 * hold the page still without one.
 *
 * Call `kept` when the person keeps editing, and `discarded` once they gave the changes up: when Back opened the
 * question, `discarded` asks the next editor with unsaved changes, or goes where Back was heading if there is none.
 */
export function useUnsavedChangesGuard(dirty: boolean, ask: () => boolean) {
  const onAsk = useEffectEvent(ask);
  const editorRef = useRef<Editor | null>(null);

  useLayoutEffect(() => {
    if (!dirty) return;
    const editor: Editor = { ask: () => onAsk() };
    editorRef.current = editor;
    add(editor);
    return () => {
      // Saved or closed some other way while its question was open: there is nothing left to discard.
      if (editors.at(-1) === editor) backAsked = false;
      remove(editor);
    };
  }, [dirty]);

  return {
    kept() { backAsked = false; },
    discarded() {
      if (editorRef.current) remove(editorRef.current);
      if (!backAsked) return;
      const next = editors.at(-1);
      if (next) backAsked = next.ask();
      else { backAsked = false; leave(); }
    },
  };
}
