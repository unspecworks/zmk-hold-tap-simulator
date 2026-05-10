import type { KeyboardLayout, KeyPosition } from "@/core/types";

export type ErgoLayoutMeta = {
  alphasInner30: number[];
  outerLeft: number[];
  outerRight: number[];
  homeRow: number[];
  thumbs: number[];
};

// Default keycap legends. Outer column extras (leftmost / rightmost cols)
// follow Miryoku-Corne42 convention.
const ROW_LEGENDS: { left: string[]; right: string[] }[] = [
  // Row 0: outer-extras + alpha row 1
  { left: ["`", "Q", "W", "E", "R", "T"], right: ["Y", "U", "I", "O", "P", "["] },
  // Row 1
  { left: ["Tab", "A", "S", "D", "F", "G"], right: ["H", "J", "K", "L", ";", "'"] },
  // Row 2
  { left: ["LSft", "Z", "X", "C", "V", "B"], right: ["N", "M", ",", ".", "/", "RSft"] },
];

const ROW_CODES: { left: string[]; right: string[] }[] = [
  { left: ["Backquote", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT"], right: ["KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft"] },
  { left: ["Tab", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG"], right: ["KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"] },
  { left: ["ShiftLeft", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB"], right: ["KeyN", "KeyM", "Comma", "Period", "Slash", "ShiftRight"] },
];

// Column stagger (y offset in 1u) for left side, outer→inner col indices 0..5.
const STAGGER_LEFT = [0.25, 0.25, 0, -0.25, 0, 0.25];
// Right side mirrored: inner→outer col indices 0..5.
const STAGGER_RIGHT = [0.25, 0, -0.25, 0, 0.25, 0.25];

const SPLIT_GAP = 1; // 1u gap between L col 5 and R col 0
const LEFT_X = (col: number) => col;             // 0..5
const RIGHT_X = (col: number) => 6 + SPLIT_GAP + col; // 7..12

// Thumbs: positions just below row 2 (which sits at y in [2, 3]).
// Outer→inner left then inner→outer right.
const THUMB_DEFS: { x: number; y: number; legend: string; code: string }[] = [
  { x: 3.5, y: 3.4, legend: "Esc", code: "Escape" },
  { x: 4.5, y: 3.6, legend: "Tab", code: "Tab" },
  { x: 5.5, y: 3.8, legend: "Spc", code: "Space" },
  { x: 6.5 + SPLIT_GAP - 1, y: 3.8, legend: "Ent", code: "Enter" }, // = 6.5
  { x: 7.5 + SPLIT_GAP - 1, y: 3.6, legend: "Bsp", code: "Backspace" }, // 7.5
  { x: 8.5 + SPLIT_GAP - 1, y: 3.4, legend: "Del", code: "Delete" }, // 8.5
];

function buildPositions(): KeyPosition[] {
  const positions: KeyPosition[] = [];
  let index = 0;

  // 3 alpha rows (each row left side then right side)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      positions.push({
        index: index++,
        x: LEFT_X(col),
        y: row + STAGGER_LEFT[col]!,
        width: 1,
        height: 1,
        legendQwerty: ROW_LEGENDS[row]!.left[col]!,
        eventCode: ROW_CODES[row]!.left[col]!,
      });
    }
    for (let col = 0; col < 6; col++) {
      positions.push({
        index: index++,
        x: RIGHT_X(col),
        y: row + STAGGER_RIGHT[col]!,
        width: 1,
        height: 1,
        legendQwerty: ROW_LEGENDS[row]!.right[col]!,
        eventCode: ROW_CODES[row]!.right[col]!,
      });
    }
  }

  // Thumbs
  for (const t of THUMB_DEFS) {
    positions.push({
      index: index++,
      x: t.x,
      y: t.y,
      width: 1,
      height: 1,
      legendQwerty: t.legend,
      eventCode: t.code,
    });
  }
  return positions;
}

export const CORNE: KeyboardLayout = {
  id: "corne-42",
  displayName: "Corne 3×6+3",
  positions: buildPositions(),
};

// Position-index meta. Indices follow the buildPositions() order:
// row0 L (0..5), row0 R (6..11), row1 L (12..17), row1 R (18..23),
// row2 L (24..29), row2 R (30..35), thumbs (36..41).
export const CORNE_META: ErgoLayoutMeta = {
  // Inner 5 cols per side per row (skip outer col 0 on each side).
  // Row0 L 1..5 = positions 1..5; Row0 R 0..4 = positions 6..10. (Skip 11 = outer right.)
  alphasInner30: [
    1, 2, 3, 4, 5,           // Q W E R T
    6, 7, 8, 9, 10,          // Y U I O P
    13, 14, 15, 16, 17,      // A S D F G
    18, 19, 20, 21, 22,      // H J K L ;
    25, 26, 27, 28, 29,      // Z X C V B
    30, 31, 32, 33, 34,      // N M , . /
  ],
  outerLeft: [0, 12, 24],   // ` Tab LSft
  outerRight: [11, 23, 35], // [ ' RSft
  // Inner home row: L 1..5 = 13..17, R 0..4 = 18..22
  homeRow: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
  // 6 thumbs in order: outer-left → inner-left → inner-right → outer-right
  thumbs: [36, 37, 38, 39, 40, 41],
};
