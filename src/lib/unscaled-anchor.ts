/** What a Base UI positioner accepts as an anchor: Floating UI's virtual element. */
export type VirtualAnchor = { getBoundingClientRect: () => DOMRect; contextElement?: Element };

/**
 * The element's box without its own scale: `scale` and the scale in `transform`, such as a control's press shrink.
 * Translation, ancestors' transforms and mirroring stay in. A rotated or skewed element returns its plain box.
 */
export function unscaledRect(element: Element): DOMRect {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  if (style.rotate && style.rotate !== "none") return rect;
  const own = parseScale(style.scale);
  const matrix = parseMatrix(style.transform);
  if (!own || !matrix) return rect;
  const sx = own[0] * matrix[0];
  const sy = own[1] * matrix[1];
  if (Math.abs(sx) === 1 && Math.abs(sy) === 1) return rect;
  if (sx === 0 || sy === 0) return rect;
  const width = rect.width / Math.abs(sx);
  const height = rect.height / Math.abs(sy);
  // Only |s| comes out; a mirror (negative s) stays. About the transform origin o, the scaled centre is
  // o + s(w/2 - o) from the layout edge and the wanted one o + sign(s)(w/2 - o): they differ by (sign(s) - s)(w/2 - o).
  const [ox, oy] = parseOrigin(style.transformOrigin);
  const cx = rect.x + rect.width / 2 + (Math.sign(sx) - sx) * (width / 2 - ox);
  const cy = rect.y + rect.height / 2 + (Math.sign(sy) - sy) * (height / 2 - oy);
  // Floating UI rounds to device pixels, so float error on a box at x.25 could flip a whole pixel: drop it.
  return new DOMRect(snap(cx - width / 2), snap(cy - height / 2), snap(width), snap(height));
}

/**
 * A positioner anchor that measures the trigger without its own scale, so a pressed trigger (which shrinks to 0.96)
 * does not move the tooltip or menu anchored to it. Floating UI still watches the element itself for real moves.
 * Null (no trigger mounted) leaves Base UI on its default anchor.
 */
export function unscaledAnchor(element: Element | null): VirtualAnchor | null {
  return element ? { contextElement: element, getBoundingClientRect: () => unscaledRect(element) } : null;
}

function snap(value: number) {
  return Math.round(value * 1e4) / 1e4;
}

function parseScale(value: string): [number, number] | null {
  if (!value || value === "none") return [1, 1];
  const parts = value.trim().split(/\s+/).map(Number);
  if (parts.some(Number.isNaN)) return null;
  return [parts[0], parts[1] ?? parts[0]];
}

/** The x and y scale of a 2D transform with no rotation or skew; null for anything else. */
function parseMatrix(value: string): [number, number] | null {
  if (!value || value === "none") return [1, 1];
  const match = /^matrix\(([^)]+)\)$/.exec(value.trim());
  if (!match) return null;
  const [a, b, c, d] = match[1].split(",").map(Number);
  if (b !== 0 || c !== 0) return null;
  return [a, d];
}

function parseOrigin(value: string): [number, number] {
  const [x, y] = (value || "").split(/\s+/).map(part => Number.parseFloat(part));
  return [Number.isNaN(x) ? 0 : x, Number.isNaN(y) ? 0 : y];
}
