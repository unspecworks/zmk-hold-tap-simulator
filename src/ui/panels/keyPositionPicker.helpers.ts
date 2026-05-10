import type { KeyPosition } from "@/core/types";

/** Parse a free-form comma-separated string into a list of position indices.
 *  Empty tokens, whitespace, and non-numeric entries are dropped. */
export function parseHoldTriggerInput(raw: string): number[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
}

export type Rect = { x: number; y: number; w: number; h: number };

/** Pixel bounding box of a key, mirroring VirtualKeyboard's coordinate model:
 *  left = x*UNIT, top = y*UNIT, width = w*UNIT - GAP, height = h*UNIT - GAP. */
function keyBox(k: KeyPosition, unitPx: number, gapPx: number): Rect {
  return {
    x: k.x * unitPx,
    y: k.y * unitPx,
    w: k.width * unitPx - gapPx,
    h: k.height * unitPx - gapPx,
  };
}

/** AABB intersection (edge contact counts as intersect). */
export function rectIntersectsKey(
  rect: Rect,
  key: KeyPosition,
  unitPx: number,
  gapPx: number,
): boolean {
  const b = keyBox(key, unitPx, gapPx);
  return (
    rect.x <= b.x + b.w &&
    rect.x + rect.w >= b.x &&
    rect.y <= b.y + b.h &&
    rect.y + rect.h >= b.y
  );
}

/** Classify each position as left/right side based on its center vs. the
 *  layout's horizontal midline. Used by the picker's "Select left/right" buttons. */
export function classifySides(positions: KeyPosition[]): { left: number[]; right: number[] } {
  if (positions.length === 0) return { left: [], right: [] };
  const minX = Math.min(...positions.map((p) => p.x));
  const maxX = Math.max(...positions.map((p) => p.x + p.width));
  const mid = (minX + maxX) / 2;
  const left: number[] = [];
  const right: number[] = [];
  for (const p of positions) {
    const center = p.x + p.width / 2;
    if (center < mid) left.push(p.index);
    else right.push(p.index);
  }
  return { left, right };
}
