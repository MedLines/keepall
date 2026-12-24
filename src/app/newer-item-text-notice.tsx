import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/primitives/button";
import type { NewerItemText } from "@/domain/item-text";
import type { useNewerItemText } from "./use-newer-item-text";

/** The end of an item's editor: why the last save wrote nothing, and the button that adds newer text to the draft. */
export function NewerItemTextNotice({ newerText, disabled, onAdd }: {
  newerText: ReturnType<typeof useNewerItemText>;
  disabled: boolean;
  onAdd: (newer: NewerItemText) => void;
}) {
  const { unresolved, message, status, addLabel } = newerText;
  const ref = useRef<HTMLDivElement | null>(null);
  // On a phone the end of the editor sits below the fold of the dialog's scroll area.
  useEffect(() => {
    if (message) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [message]);
  if (!message && !status) return null;
  return <div ref={ref} className="grid scroll-mb-5 justify-items-start gap-5">
    {message ? <p role="alert" className="text-sm text-text-danger">{message}</p> : null}
    {unresolved ? <Button disabled={disabled} onClick={() => onAdd(unresolved)}>{addLabel}</Button> : null}
    {status ? <p role="status" className="text-sm text-text-secondary">{status}</p> : null}
  </div>;
}
