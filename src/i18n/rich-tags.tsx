import type { ReactNode } from "react";

/** `<sr>…</sr>` in a rich message: text only screen readers announce. Use with `t.rich(key, { sr: srOnly })`. */
export const srOnly = (chunks: ReactNode) => <span className="sr-only">{chunks}</span>;
