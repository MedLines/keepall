import { notFound } from "next/navigation";

/**
 * A URL no route matches. The app and the extension bridge have separate root layouts, so Next's own
 * 404 for unmatched URLs would render without the app's layout; this renders it inside, as before.
 */
export default function MissingPage(): never {
  notFound();
}
