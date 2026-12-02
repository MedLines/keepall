/**
 * Collision avoidance for a popup held open in place (the design site's open looks): it keeps the side and
 * alignment it asks for wherever its box sits in the window, instead of flipping away from the window's edge.
 */
export const HELD_IN_PLACE = { side: "none", align: "none", fallbackAxisSide: "none" } as const;

/**
 * Positioner props for an app popup that a page may hold open in its own box: none when `open` is left out, as in
 * the app; held, it sits in the box (absolute, which the box contains) and keeps its side.
 */
export function heldPositionerProps(open: boolean | undefined) {
  return open === undefined ? {} : { collisionAvoidance: HELD_IN_PLACE, positionMethod: "absolute" as const };
}
