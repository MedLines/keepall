"use client";

import { useState } from "react";
import type { CollectionDeleteDestination } from "@/persistence/collections";
import { CollectionDeleteOptions } from "@/app/collection-delete-options";

/**
 * The Delete collection dialog's choice: the real CollectionDeleteOptions (collection-delete-options.tsx), two
 * RadioCards with a label and a description. `busy` is the state while the deletion runs: the fieldset disables
 * both cards.
 */
export function CollectionDeleteOptionsDemo({ busy = false }: { busy?: boolean }) {
  const [value, setValue] = useState<CollectionDeleteDestination>("unsorted");
  return <div className="w-full max-w-104 text-start"><CollectionDeleteOptions value={value} busy={busy} onChange={setValue} /></div>;
}
