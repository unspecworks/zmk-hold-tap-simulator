import type {
  Binding,
  KeyboardLayout,
} from "@/core/types";
import type { ErgoLayoutMeta } from "@/layouts/corne";
import { QWERTY_LEGEND_TO_KEYCODE } from "@/layouts/qwerty60";
import type { KeymapResult } from "./types";
import { LT_DEF, buildHrmDefs } from "./factories.helpers";

// ─── Alpha alphabets ───────────────────────────────────────────────────
//
// 30 keycodes in canonical order:
//   row0 left 5, row0 right 5, row1 left 5, row1 right 5, row2 left 5, row2 right 5
//
// QWERTY:    Q W E R T   Y U I O P   A S D F G   H J K L ;   Z X C V B   N M , . /
// Colemak-DH:Q W F P B   J L U Y ;   A R S T G   M N E I O   Z X C D V   K H , . /
const QWERTY_30: string[] = [
  "Q","W","E","R","T",  "Y","U","I","O","P",
  "A","S","D","F","G",  "H","J","K","L","SEMI",
  "Z","X","C","V","B",  "N","M","COMMA","DOT","FSLH",
];
const COLEMAK_DH_30: string[] = [
  "Q","W","F","P","B",  "J","L","U","Y","SEMI",
  "A","R","S","T","G",  "M","N","E","I","O",
  "Z","X","C","D","V",  "K","H","COMMA","DOT","FSLH",
];

// Home-row tap keys are positions 10..19 of the alpha alphabet (inner home row).
function homeRowTaps(alpha30: string[]): string[] {
  return alpha30.slice(10, 20);
}

// Mods for home row (left pinky..inner, right inner..pinky). Index 4 and 5 are
// the index-finger inner positions and stay plain kp.
const HOME_ROW_MODS: (string | null)[] = [
  "LGUI", "LALT", "LCTRL", "LSHIFT", null,
  null,   "RSHIFT", "RCTRL", "RALT", "RGUI",
];

// ─── Thumb tap keys per board (by thumb count) ─────────────────────────
//
// Order: outer-left → inner-left → inner-right → outer-right.
// Picked to match Miryoku canonical thumbs (ESC/TAB/SPACE | ENTER/BSPC/DEL)
// where the count permits, with sensible fallbacks for 4 and 8.
const BASIC_THUMB_BY_COUNT: Record<number, string[]> = {
  4: ["LALT", "SPACE", "BSPC", "RALT"],
  6: ["ESC", "TAB", "SPACE", "ENTER", "BSPC", "DEL"],
  8: ["LCTRL", "LGUI", "LALT", "SPACE", "BSPC", "RALT", "RGUI", "RCTRL"],
};

const MIRYOKU_THUMB_BY_COUNT: Record<number, string[]> = {
  // mini-Miryoku (Sweep): just SPACE + BSPC LT'd, outer two get TAB / ENTER as basic kp
  4: ["TAB", "SPACE", "BSPC", "ENTER"],
  6: ["ESC", "TAB", "SPACE", "ENTER", "BSPC", "DEL"],
  // 8-thumb (Totem): outer two are plain kp (Ctrl), middle 6 are LT
  8: ["LCTRL", "ESC", "TAB", "SPACE", "ENTER", "BSPC", "DEL", "RCTRL"],
};

// ─── Helpers ───────────────────────────────────────────────────────────

/** Build basic kp bindings for the outer columns (Corne 42 only; empty for 3×5 boards). */
function buildOuterBindings(meta: ErgoLayoutMeta, layout: KeyboardLayout): Record<number, Binding> {
  const out: Record<number, Binding> = {};
  for (const idx of [...meta.outerLeft, ...meta.outerRight]) {
    const pos = layout.positions.find((p) => p.index === idx);
    if (!pos) continue;
    const code = QWERTY_LEGEND_TO_KEYCODE[pos.legendQwerty];
    if (code) out[idx] = { kind: "kp", keycode: code };
  }
  return out;
}

/** Apply a 30-keycode alpha alphabet to the inner alphas. */
function applyAlphas(
  bindings: Record<number, Binding>,
  meta: ErgoLayoutMeta,
  alpha30: string[]
) {
  for (let i = 0; i < 30; i++) {
    const idx = meta.alphasInner30[i]!;
    bindings[idx] = { kind: "kp", keycode: alpha30[i]! };
  }
}

/** Override home row with HRM ht bindings + plain kp on index inner positions. */
function applyMiryokuHomeRow(
  bindings: Record<number, Binding>,
  meta: ErgoLayoutMeta,
  alpha30: string[]
) {
  const taps = homeRowTaps(alpha30);
  for (let i = 0; i < 10; i++) {
    const idx = meta.homeRow[i]!;
    const mod = HOME_ROW_MODS[i];
    const tap = taps[i]!;
    if (mod) {
      const defId = i < 5 ? "hml" : "hmr";
      bindings[idx] = { kind: "ht", defId, holdParam: mod, tapParam: tap };
    } else {
      bindings[idx] = { kind: "kp", keycode: tap };
    }
  }
}

/** Apply basic-keymap thumb bindings (no LT). */
function applyBasicThumbs(bindings: Record<number, Binding>, meta: ErgoLayoutMeta) {
  const codes = BASIC_THUMB_BY_COUNT[meta.thumbs.length] ?? [];
  for (let i = 0; i < meta.thumbs.length; i++) {
    bindings[meta.thumbs[i]!] = { kind: "kp", keycode: codes[i] ?? "SPACE" };
  }
}

/** Apply Miryoku-style thumbs (LT on most positions, plain kp on outer 2 for 8-thumb boards). */
function applyMiryokuThumbs(bindings: Record<number, Binding>, meta: ErgoLayoutMeta) {
  const codes = MIRYOKU_THUMB_BY_COUNT[meta.thumbs.length] ?? [];
  const totalThumbs = meta.thumbs.length;
  for (let i = 0; i < totalThumbs; i++) {
    const tap = codes[i] ?? "SPACE";
    const isOuterPair = totalThumbs === 8 && (i === 0 || i === 7);
    if (isOuterPair) {
      bindings[meta.thumbs[i]!] = { kind: "kp", keycode: tap };
    } else {
      bindings[meta.thumbs[i]!] = { kind: "ht", defId: "lt", holdParam: "1", tapParam: tap };
    }
  }
}

/**
 * Number + symbol layer for inner-30 alphas. Row 0 is the digit row, row 1
 * is unshifted punctuation, row 2 falls through (trans). Outer columns and
 * thumbs aren't touched here — they're left unset on Layer 1 so the engine
 * falls back to Base for shift, modifiers, and space.
 *
 * Keycodes are raw (N1..N0, MINUS, EQUAL, …) so that the existing
 * hidToTypedString mapping handles them without any new shift logic.
 */
const SYM_LAYER_30: string[] = [
  // Row 0: digits
  "N1", "N2", "N3", "N4", "N5",  "N6", "N7", "N8", "N9", "N0",
  // Row 1: unshifted punctuation
  "GRAVE", "MINUS", "EQUAL", "LBKT", "RBKT",  "BSLH", "SEMI", "SQT", "COMMA", "FSLH",
  // Row 2: trans (filled in as null below — emit no binding so Base shows through)
  "", "", "", "", "",  "", "", "", "", "",
];

function buildLayer1Bindings(meta: ErgoLayoutMeta): Record<number, Binding> {
  const out: Record<number, Binding> = {};
  for (let i = 0; i < 30; i++) {
    const code = SYM_LAYER_30[i]!;
    if (!code) continue;
    const idx = meta.alphasInner30[i]!;
    out[idx] = { kind: "kp", keycode: code };
  }
  return out;
}

function makeLayers(
  baseBindings: Record<number, Binding>,
  layer1Bindings: Record<number, Binding> = {},
) {
  return [
    { id: 0, name: "Base", bindings: baseBindings },
    { id: 1, name: "Sym/Num", bindings: layer1Bindings },
  ];
}

// ─── Public factories ──────────────────────────────────────────────────

export function basicErgoQwerty(meta: ErgoLayoutMeta, layout: KeyboardLayout): KeymapResult {
  const bindings = buildOuterBindings(meta, layout);
  applyAlphas(bindings, meta, QWERTY_30);
  applyBasicThumbs(bindings, meta);
  // Basic preset has no LT, but populate Layer 1 anyway so its definition is
  // consistent with the Miryoku presets — keeps the editor view honest if a
  // user adds a layer-tap by hand.
  return { holdTapDefs: [], layers: makeLayers(bindings, buildLayer1Bindings(meta)) };
}

export function miryokuQwerty(meta: ErgoLayoutMeta, layout: KeyboardLayout): KeymapResult {
  const bindings = buildOuterBindings(meta, layout);
  applyAlphas(bindings, meta, QWERTY_30);
  applyMiryokuHomeRow(bindings, meta, QWERTY_30);
  applyMiryokuThumbs(bindings, meta);
  const { hml, hmr } = buildHrmDefs(meta);
  return {
    holdTapDefs: [hml, hmr, LT_DEF],
    layers: makeLayers(bindings, buildLayer1Bindings(meta)),
  };
}

export function miryokuColemakDh(meta: ErgoLayoutMeta, layout: KeyboardLayout): KeymapResult {
  const bindings = buildOuterBindings(meta, layout);
  applyAlphas(bindings, meta, COLEMAK_DH_30);
  applyMiryokuHomeRow(bindings, meta, COLEMAK_DH_30);
  applyMiryokuThumbs(bindings, meta);
  const { hml, hmr } = buildHrmDefs(meta);
  return {
    holdTapDefs: [hml, hmr, LT_DEF],
    layers: makeLayers(bindings, buildLayer1Bindings(meta)),
  };
}
