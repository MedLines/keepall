import type { ReactNode } from "react";
import { DesignChrome } from "./design-chrome";

/** Every design page shares one frame, so the sidebar and its scroll position stay put between pages. */
export default function DesignPagesLayout({ children }: { children: ReactNode }) {
  return <DesignChrome>{children}</DesignChrome>;
}
