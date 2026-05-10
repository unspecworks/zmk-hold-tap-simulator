import type { HoldTapDefinition } from "@/core/types";
import type { ErgoLayoutMeta } from "@/layouts/corne";

const HRM_BASE = {
  kind: "mod-tap" as const,
  flavor: "balanced" as const,
  tappingTermMs: 280,
  quickTapMs: 175,
  requirePriorIdleMs: 150,
  holdWhileUndecided: false,
  holdWhileUndecidedLinger: false,
  retroTap: false,
  holdTriggerOnRelease: true,
};

export const LT_DEF: HoldTapDefinition = {
  id: "lt",
  displayName: "Layer-tap (thumb)",
  kind: "layer-tap",
  flavor: "tap-preferred",
  tappingTermMs: 200,
  quickTapMs: -1,
  requirePriorIdleMs: -1,
  holdWhileUndecided: false,
  holdWhileUndecidedLinger: false,
  retroTap: false,
  holdTriggerKeyPositions: [],
  holdTriggerOnRelease: false,
};

/**
 * Miryoku-style home-row mod definitions, split per side.
 * `hml` triggers on the opposite (right) hand's alphas, `hmr` on the left's.
 *
 * `alphasInner30` is row-interleaved: each row's 5 left-hand keys come first,
 * then its 5 right-hand keys, repeated for 3 rows. Naively slicing [0..15)
 * mixes Row 0 L+R+Row 1 L (which was the previous bug — `hml` ended up
 * triggering on its own side's keys for rows 0 and 1, breaking opposite-hand
 * gating). The split below walks row-by-row to keep each side clean.
 */
function splitAlphasBySide(alphasInner30: number[]): { left: number[]; right: number[] } {
  const left: number[] = [];
  const right: number[] = [];
  for (let row = 0; row < 3; row++) {
    const base = row * 10;
    left.push(...alphasInner30.slice(base, base + 5));
    right.push(...alphasInner30.slice(base + 5, base + 10));
  }
  return { left, right };
}

export function buildHrmDefs(meta: ErgoLayoutMeta): {
  hml: HoldTapDefinition;
  hmr: HoldTapDefinition;
} {
  const { left: leftAlphas, right: rightAlphas } = splitAlphasBySide(meta.alphasInner30);
  return {
    hml: {
      ...HRM_BASE,
      id: "hml",
      displayName: "Home-row mod (left)",
      holdTriggerKeyPositions: [...rightAlphas],
    },
    hmr: {
      ...HRM_BASE,
      id: "hmr",
      displayName: "Home-row mod (right)",
      holdTriggerKeyPositions: [...leftAlphas],
    },
  };
}
