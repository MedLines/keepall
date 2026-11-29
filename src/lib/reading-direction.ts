/** True when `element` (the document by default) is laid out right to left, from <html dir> or a closer dir. */
export function isRightToLeft(element: Element = document.documentElement): boolean {
  return getComputedStyle(element).direction === "rtl";
}

/**
 * The step for a Left or Right arrow key that moves through things laid out along the line (images,
 * cards, pages): 1 for the key pointing along the reading direction (Right, or Left in a right-to-left
 * layout), -1 for the other, 0 for any other key.
 */
export function inlineArrowStep(key: string, element?: Element): -1 | 0 | 1 {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return 0;
  return (key === "ArrowRight") !== isRightToLeft(element) ? 1 : -1;
}
