const FIRST_STRONG_ISOLATE = "⁨";
const POP_DIRECTIONAL_ISOLATE = "⁩";

/**
 * User text (a title, file name, collection name or search) passed into a translated sentence. The
 * invisible isolate marks give it its own direction, so an Arabic title in an English sentence, or an
 * English one in Arabic, keeps its punctuation and the sentence's quotes in place. Where user text is an
 * element of its own, give that element dir="auto" or wrap it in <bdi> instead.
 */
export function isolate(text: string): string {
  return `${FIRST_STRONG_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}`;
}
