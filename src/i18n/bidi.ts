const FIRST_STRONG_ISOLATE = "⁨";
const POP_DIRECTIONAL_ISOLATE = "⁩";

/**
 * User text (a title, file name, collection name or search) passed into a translated sentence that has to
 * stay a string (a dialog description, a notice). The invisible isolate marks give it its own direction, so
 * an Arabic title in an English sentence, or an English one in Arabic, keeps its punctuation and the
 * sentence's quotes in place. The marks are part of the string, so use it only for text shown on screen,
 * never for labels, data, exports or text an agent reads. In JSX, IsolatedText (./isolated-text.tsx)
 * isolates without marks; where user text is an element of its own, give that element dir="auto".
 */
export function isolate(text: string): string {
  return `${FIRST_STRONG_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}`;
}
