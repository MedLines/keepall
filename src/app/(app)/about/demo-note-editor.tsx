"use client";

import { useCallback, useRef } from "react";
import { ScrollPanel } from "@/components/ui/primitives/scroll-panel";

export function DemoNoteEditor({ content, label, onChange }: { content: string; label: string; onChange: (content: string) => void }) {
  const initialContent = useRef(content);
  const attachEditor = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    node.textContent = initialContent.current;
    node.focus();
  }, []);

  return <ScrollPanel className="kd-note-editor" viewportProps={{ tabIndex: -1 }}>
    <div ref={attachEditor} className="kd-note-editable" contentEditable="plaintext-only" role="textbox" aria-multiline="true" aria-label={label} spellCheck={false}
      onInput={event => onChange(event.currentTarget.innerText)} />
  </ScrollPanel>;
}
