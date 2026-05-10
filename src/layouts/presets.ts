import type { KeyboardLayout } from "@/core/types";
import type { KeymapResult } from "@/keymaps/types";
import { QWERTY60, buildDefaultQwertyBindings } from "./qwerty60";
import { CORNE, CORNE_META } from "./corne";
import { TOTEM, TOTEM_META } from "./totem";
import { SWEEP, SWEEP_META } from "./sweep";
import type { ErgoLayoutMeta } from "./corne";
import { basicErgoQwerty, miryokuQwerty, miryokuColemakDh } from "@/keymaps/factories";

export type Preset = {
  id: string;
  name: string;
  /** Group for the dropdown (e.g., "Corne 42"). */
  board: string;
  /** Variant within the board (e.g., "Miryoku Colemak-DH"). */
  variant: string;
  layout: KeyboardLayout;
  keymap: KeymapResult;
};

// ANSI 60% gets a hand-crafted "default QWERTY" keymap (no factories — the
// existing buildDefaultQwertyBindings handles it).
const ANSI_60_DEFAULT: Preset = {
  id: "ansi-60-default",
  name: "ANSI 60% · Default QWERTY",
  board: "ANSI 60%",
  variant: "Default QWERTY",
  layout: QWERTY60,
  keymap: {
    holdTapDefs: [],
    layers: [
      { id: 0, name: "Base", bindings: buildDefaultQwertyBindings() },
      { id: 1, name: "Layer 1", bindings: {} },
    ],
  },
};

function ergoPresets(
  board: string,
  layout: KeyboardLayout,
  meta: ErgoLayoutMeta
): Preset[] {
  return [
    {
      id: `${layout.id}-basic`,
      name: `${board} · Basic QWERTY`,
      board,
      variant: "Basic QWERTY",
      layout,
      keymap: basicErgoQwerty(meta, layout),
    },
    {
      id: `${layout.id}-miryoku-qwerty`,
      name: `${board} · Miryoku QWERTY`,
      board,
      variant: "Miryoku QWERTY",
      layout,
      keymap: miryokuQwerty(meta, layout),
    },
    {
      id: `${layout.id}-miryoku-colemak`,
      name: `${board} · Miryoku Colemak-DH`,
      board,
      variant: "Miryoku Colemak-DH",
      layout,
      keymap: miryokuColemakDh(meta, layout),
    },
  ];
}

export const PRESETS: Preset[] = [
  ANSI_60_DEFAULT,
  ...ergoPresets("Corne 42", CORNE, CORNE_META),
  ...ergoPresets("Totem 38", TOTEM, TOTEM_META),
  ...ergoPresets("Sweep 34", SWEEP, SWEEP_META),
];

export const DEFAULT_PRESET_ID = "ansi-60-default";

export function getPreset(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** Build a `Record<eventCode, position>` for the layout. Used by useKeyboardCapture. */
export function buildEventCodeMap(layout: KeyboardLayout): Record<string, number> {
  return Object.fromEntries(layout.positions.map((p) => [p.eventCode, p.index]));
}
