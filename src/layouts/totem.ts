import type { KeyboardLayout, KeyPosition } from "@/core/types";
import type { ErgoLayoutMeta } from "./corne";

/**
 * Totem 38: row 0/1 are 5+5 inner keys with 10° splay on the outermost
 * pinkies (col 1/11), 4° splay on the next column (col 2/10), and a
 * vertical staircase on the middle 6. Row 2 adds an extra pinky each side
 * (col 0 / col 12, both 10°). Row 3 is a 6-key curved thumb cluster (no
 * rotation on the outer thumbs, ±15° / ±30° as you walk inward).
 *
 * Coordinates and angles are taken from the canonical Totem KLE layout — the
 * pivot of every rotated key is its geometric center, so transform-origin in
 * the renderer can stay at "center" everywhere.
 */
type Spec = {
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  rotation?: number;
  /** Display legend (QWERTY assignment for alphas, label for thumbs/extras). */
  legend: string;
  /** DOM event.code matching this position. */
  code: string;
};

// Helper for the alpha keys. Legends/codes are filled in via a parallel table
// so the geometry stays readable.
type AlphaCell = {
  row: number;
  col: number;
  x: number;
  y: number;
  rotation?: number;
};

const ALPHA_GEOMETRY: AlphaCell[] = [
  // ── Row 0 ─────────────────────────────────────────────────────
  { row: 0, col: 1,  x: 0.776,  y: 1.519, rotation: -10 },
  { row: 0, col: 2,  x: 1.964,  y: 0.605, rotation:  -4 },
  { row: 0, col: 3,  x: 3.175,  y: 0     },
  { row: 0, col: 4,  x: 4.234,  y: 0.496 },
  { row: 0, col: 5,  x: 5.292,  y: 0.656 },
  { row: 0, col: 7,  x: 8.682,  y: 0.656 },
  { row: 0, col: 8,  x: 9.741,  y: 0.496 },
  { row: 0, col: 9,  x: 10.8,   y: 0     },
  { row: 0, col: 10, x: 12.007, y: 0.606, rotation:   4 },
  { row: 0, col: 11, x: 13.199, y: 1.520, rotation:  10 },

  // ── Row 1 ─────────────────────────────────────────────────────
  { row: 1, col: 1,  x: 0.95,   y: 2.504, rotation: -10 },
  { row: 1, col: 2,  x: 2.033,  y: 1.602, rotation:  -4 },
  { row: 1, col: 3,  x: 3.175,  y: 1     },
  { row: 1, col: 4,  x: 4.234,  y: 1.496 },
  { row: 1, col: 5,  x: 5.292,  y: 1.656 },
  { row: 1, col: 7,  x: 8.682,  y: 1.661 },
  { row: 1, col: 8,  x: 9.741,  y: 1.496 },
  { row: 1, col: 9,  x: 10.8,   y: 1     },
  { row: 1, col: 10, x: 11.937, y: 1.603, rotation:   4 },
  { row: 1, col: 11, x: 13.026, y: 2.505, rotation:  10 },

  // ── Row 2 (with extra pinkies on cols 0 and 12) ──────────────
  { row: 2, col: 0,  x: 0,      y: 3.231, rotation: -10 }, // extra L pinky
  { row: 2, col: 1,  x: 1.124,  y: 3.489, rotation: -10 },
  { row: 2, col: 2,  x: 2.103,  y: 2.6,   rotation:  -4 },
  { row: 2, col: 3,  x: 3.175,  y: 2     },
  { row: 2, col: 4,  x: 4.234,  y: 2.496 },
  { row: 2, col: 5,  x: 5.292,  y: 2.656 },
  { row: 2, col: 7,  x: 8.682,  y: 2.661 },
  { row: 2, col: 8,  x: 9.741,  y: 2.496 },
  { row: 2, col: 9,  x: 10.8,   y: 2     },
  { row: 2, col: 10, x: 11.868, y: 2.601, rotation:   4 },
  { row: 2, col: 11, x: 12.852, y: 3.49,  rotation:  10 },
  { row: 2, col: 12, x: 13.973, y: 3.231, rotation:  10 }, // extra R pinky
];

// QWERTY legend + DOM event code per (row, col). Matches the Sweep / Corne
// QWERTY assignment for the inner 30 alphas; row 2 outermost extras (cols
// 0 and 12) are LSft/RSft.
const LEGEND_BY_ROW_COL: Record<string, { legend: string; code: string }> = {
  // Row 0
  "0,1":  { legend: "Q", code: "KeyQ" },
  "0,2":  { legend: "W", code: "KeyW" },
  "0,3":  { legend: "E", code: "KeyE" },
  "0,4":  { legend: "R", code: "KeyR" },
  "0,5":  { legend: "T", code: "KeyT" },
  "0,7":  { legend: "Y", code: "KeyY" },
  "0,8":  { legend: "U", code: "KeyU" },
  "0,9":  { legend: "I", code: "KeyI" },
  "0,10": { legend: "O", code: "KeyO" },
  "0,11": { legend: "P", code: "KeyP" },
  // Row 1
  "1,1":  { legend: "A", code: "KeyA" },
  "1,2":  { legend: "S", code: "KeyS" },
  "1,3":  { legend: "D", code: "KeyD" },
  "1,4":  { legend: "F", code: "KeyF" },
  "1,5":  { legend: "G", code: "KeyG" },
  "1,7":  { legend: "H", code: "KeyH" },
  "1,8":  { legend: "J", code: "KeyJ" },
  "1,9":  { legend: "K", code: "KeyK" },
  "1,10": { legend: "L", code: "KeyL" },
  "1,11": { legend: ";", code: "Semicolon" },
  // Row 2 (extras on 0 and 12)
  "2,0":  { legend: "LSft", code: "ShiftLeft" },
  "2,1":  { legend: "Z", code: "KeyZ" },
  "2,2":  { legend: "X", code: "KeyX" },
  "2,3":  { legend: "C", code: "KeyC" },
  "2,4":  { legend: "V", code: "KeyV" },
  "2,5":  { legend: "B", code: "KeyB" },
  "2,7":  { legend: "N", code: "KeyN" },
  "2,8":  { legend: "M", code: "KeyM" },
  "2,9":  { legend: ",", code: "Comma" },
  "2,10": { legend: ".", code: "Period" },
  "2,11": { legend: "/", code: "Slash" },
  "2,12": { legend: "RSft", code: "ShiftRight" },
};

const THUMB_GEOMETRY: Spec[] = [
  // 6 thumbs, ordered outer-left → inner-left → innermost-L → innermost-R → inner-right → outer-right
  { row: 3, col: 3,  x: 3.938,  y: 3.714,                   w: 1.059, legend: "Esc", code: "Escape" },
  { row: 3, col: 4,  x: 5.11,   y: 3.878, rotation:  15,    w: 1.059, legend: "Tab", code: "Tab" },
  { row: 3, col: 5,  x: 6.195,  y: 4.329, rotation:  30,    w: 1.059, legend: "Spc", code: "Space" },
  { row: 3, col: 7,  x: 7.781,  y: 4.329, rotation: -30,    w: 1.059, legend: "Ent", code: "Enter" },
  { row: 3, col: 8,  x: 8.866,  y: 3.878, rotation: -15,    w: 1.059, legend: "Bsp", code: "Backspace" },
  { row: 3, col: 9,  x: 10.037, y: 3.714,                   w: 1.059, legend: "Del", code: "Delete" },
];

const KEY_W = 1.059;

function buildPositions(): KeyPosition[] {
  const positions: KeyPosition[] = [];
  let index = 0;
  for (const cell of ALPHA_GEOMETRY) {
    const k = LEGEND_BY_ROW_COL[`${cell.row},${cell.col}`];
    if (!k) throw new Error(`missing legend for totem cell ${cell.row},${cell.col}`);
    const pos: KeyPosition = {
      index: index++,
      x: cell.x,
      y: cell.y,
      width: KEY_W,
      height: 1,
      legendQwerty: k.legend,
      eventCode: k.code,
    };
    if (cell.rotation !== undefined) pos.rotation = cell.rotation;
    positions.push(pos);
  }
  for (const t of THUMB_GEOMETRY) {
    const pos: KeyPosition = {
      index: index++,
      x: t.x,
      y: t.y,
      width: t.w,
      height: 1,
      legendQwerty: t.legend,
      eventCode: t.code,
    };
    if (t.rotation !== undefined) pos.rotation = t.rotation;
    positions.push(pos);
  }
  return positions;
}

export const TOTEM: KeyboardLayout = {
  id: "totem-38",
  displayName: "Totem 3×5+ext+6thumb",
  positions: buildPositions(),
};

// Index map after buildPositions:
// Row 0 alphas: 0..9 (col 1,2,3,4,5,7,8,9,10,11 in that order)
// Row 1 alphas: 10..19
// Row 2:        20..31  (20 = extra L, 21..25 = Z X C V B,
//                        26..30 = N M , . /, 31 = extra R)
// Thumbs:       32..37
export const TOTEM_META: ErgoLayoutMeta = {
  // 30 inner alphas, in row-major (5L + 5R) × 3 rows order — same shape as
  // CORNE_META so the keymap factories work unchanged.
  alphasInner30: [
    0, 1, 2, 3, 4,         // Row 0 L (Q W E R T)
    5, 6, 7, 8, 9,         // Row 0 R (Y U I O P)
    10, 11, 12, 13, 14,    // Row 1 L (A S D F G)
    15, 16, 17, 18, 19,    // Row 1 R (H J K L ;)
    21, 22, 23, 24, 25,    // Row 2 L (Z X C V B)  ← skip 20 (extra pinky)
    26, 27, 28, 29, 30,    // Row 2 R (N M , . /)  ← skip 31 (extra pinky)
  ],
  outerLeft: [20],   // extra L pinky on row 2
  outerRight: [31],  // extra R pinky on row 2
  homeRow: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
  thumbs: [32, 33, 34, 35, 36, 37],
};
