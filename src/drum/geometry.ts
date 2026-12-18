// The drum spans about 2R top to bottom. Pick the angle per card so that span fills the
// height we're given, with SLOT fixed so cards keep overlapping into a stack.
// Ported from render()/geometry() in the HTML prototype.

export const SLOT = 74;
export const CARD_HEIGHT = 88;
export const PERSPECTIVE = 920;
export const MAX_CARD_WIDTH = 430;
/** Cards rotated further than this are behind the drum and hidden. */
export const MAX_ANGLE = 84;

export interface Geometry {
  step: number; // degrees between neighbouring cards
  radius: number;
  limit: number; // cards further than this (in slots) from focus are hidden
}

export function geometry(height: number, reduceMotion: boolean): Geometry {
  const h = Math.min(height, 760);
  const sin = Math.max(0.06, Math.min(0.3, (2 * SLOT) / Math.max(240, h)));
  let step = (Math.asin(sin) * 180) / Math.PI;
  if (reduceMotion) step = Math.max(3, step * 0.7);
  const radius = SLOT / Math.sin((step * Math.PI) / 180);
  return { step, radius, limit: MAX_ANGLE / step };
}
