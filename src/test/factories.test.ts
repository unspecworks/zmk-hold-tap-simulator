import { describe, expect, it } from "vitest";
import { buildHrmDefs } from "@/keymaps/factories.helpers";
import { CORNE, CORNE_META } from "@/layouts/corne";
import { SWEEP, SWEEP_META } from "@/layouts/sweep";
import { TOTEM, TOTEM_META } from "@/layouts/totem";
import type { KeyboardLayout } from "@/core/types";

function isLeftHandPosition(layout: KeyboardLayout, posIdx: number): boolean {
  // Each ergo board has a fixed split column. Hardcoded per layout id since
  // Corne's thumbs/outers blur the gap when sorting by x alone.
  const splitX: Record<string, number> = {
    "corne-42": 6,
    "sweep-34": 5,
    "totem-38": 7,
  };
  const split = splitX[layout.id] ?? 5;
  const p = layout.positions.find((p) => p.index === posIdx);
  if (!p) throw new Error(`unknown position ${posIdx}`);
  return p.x < split;
}

describe("buildHrmDefs", () => {
  it("returns hml and hmr with mirrored alpha trigger positions for Corne", () => {
    const { hml, hmr } = buildHrmDefs(CORNE_META);
    expect(hml.id).toBe("hml");
    expect(hmr.id).toBe("hmr");
    expect(hml.kind).toBe("mod-tap");
    expect(hmr.kind).toBe("mod-tap");
    // Every hml trigger must live on the RIGHT side of the split.
    for (const idx of hml.holdTriggerKeyPositions) {
      expect(isLeftHandPosition(CORNE, idx)).toBe(false);
    }
    // Every hmr trigger must live on the LEFT side.
    for (const idx of hmr.holdTriggerKeyPositions) {
      expect(isLeftHandPosition(CORNE, idx)).toBe(true);
    }
    // 15 right alphas + 15 left alphas covered.
    expect(hml.holdTriggerKeyPositions).toHaveLength(15);
    expect(hmr.holdTriggerKeyPositions).toHaveLength(15);
  });

  it("Corne hml triggers exactly on right-side alphas (Y U I O P / H J K L ; / N M , . /)", () => {
    const { hml } = buildHrmDefs(CORNE_META);
    expect(hml.holdTriggerKeyPositions).toEqual([
      6, 7, 8, 9, 10,         // Y U I O P
      18, 19, 20, 21, 22,     // H J K L ;
      30, 31, 32, 33, 34,     // N M , . /
    ]);
  });

  it("Corne hmr triggers exactly on left-side alphas (Q W E R T / A S D F G / Z X C V B)", () => {
    const { hmr } = buildHrmDefs(CORNE_META);
    expect(hmr.holdTriggerKeyPositions).toEqual([
      1, 2, 3, 4, 5,          // Q W E R T
      13, 14, 15, 16, 17,     // A S D F G
      25, 26, 27, 28, 29,     // Z X C V B
    ]);
  });

  it("Sweep and Totem also produce side-clean trigger lists (no leakage to own hand)", () => {
    for (const [layout, meta] of [
      [SWEEP, SWEEP_META] as const,
      [TOTEM, TOTEM_META] as const,
    ]) {
      const { hml, hmr } = buildHrmDefs(meta);
      for (const idx of hml.holdTriggerKeyPositions) {
        expect(isLeftHandPosition(layout, idx)).toBe(false);
      }
      for (const idx of hmr.holdTriggerKeyPositions) {
        expect(isLeftHandPosition(layout, idx)).toBe(true);
      }
    }
  });

  it("uses balanced flavor and identical timing parameters on both sides", () => {
    const { hml, hmr } = buildHrmDefs(SWEEP_META);
    for (const d of [hml, hmr]) {
      expect(d.flavor).toBe("balanced");
      expect(d.tappingTermMs).toBe(280);
      expect(d.quickTapMs).toBe(175);
      expect(d.requirePriorIdleMs).toBe(150);
      expect(d.holdTriggerOnRelease).toBe(true);
    }
  });

  it("produces fresh arrays for each layout (no shared references)", () => {
    const a = buildHrmDefs(TOTEM_META);
    const b = buildHrmDefs(TOTEM_META);
    expect(a.hml).not.toBe(b.hml);
    expect(a.hml.holdTriggerKeyPositions).not.toBe(b.hml.holdTriggerKeyPositions);
  });
});

import { miryokuQwerty, miryokuColemakDh } from "@/keymaps/factories";
const CORNE_META_2 = CORNE_META;

describe("miryoku factories use hml/hmr split", () => {
  it("Corne miryoku QWERTY exposes [hml, hmr, lt] in holdTapDefs", () => {
    const { holdTapDefs } = miryokuQwerty(CORNE_META_2, CORNE);
    const ids = holdTapDefs.map((d) => d.id).sort();
    expect(ids).toEqual(["hml", "hmr", "lt"]);
  });

  it("left home-row positions reference defId 'hml', right ones reference 'hmr'", () => {
    const { layers } = miryokuQwerty(CORNE_META_2, CORNE);
    const base = layers[0]!.bindings;
    // homeRow[0..3] are left mod slots (index inner is i=4, plain kp).
    for (let i = 0; i < 4; i++) {
      const idx = CORNE_META_2.homeRow[i]!;
      const b = base[idx];
      expect(b?.kind).toBe("ht");
      if (b?.kind === "ht") expect(b.defId).toBe("hml");
    }
    // homeRow[6..9] are right mod slots (index inner is i=5, plain kp).
    for (let i = 6; i < 10; i++) {
      const idx = CORNE_META_2.homeRow[i]!;
      const b = base[idx];
      expect(b?.kind).toBe("ht");
      if (b?.kind === "ht") expect(b.defId).toBe("hmr");
    }
  });

  it("Colemak-DH variant also splits hml/hmr the same way", () => {
    const { holdTapDefs } = miryokuColemakDh(CORNE_META_2, CORNE);
    const ids = holdTapDefs.map((d) => d.id).sort();
    expect(ids).toEqual(["hml", "hmr", "lt"]);
  });
});

const TOTEM_META_2 = TOTEM_META;

describe("Totem layout has 38 keys with extra pinkies and 6 thumbs", () => {
  it("has 38 positions total (10 + 10 + 12 + 6)", () => {
    expect(TOTEM.positions).toHaveLength(38);
  });

  it("declares one extra pinky on each side and 6 thumbs", () => {
    expect(TOTEM_META_2.outerLeft).toEqual([20]);
    expect(TOTEM_META_2.outerRight).toEqual([31]);
    expect(TOTEM_META_2.thumbs).toHaveLength(6);
  });

  it("alphasInner30 skips the extra pinkies (pos 20 and 31)", () => {
    expect(TOTEM_META_2.alphasInner30).not.toContain(20);
    expect(TOTEM_META_2.alphasInner30).not.toContain(31);
    expect(TOTEM_META_2.alphasInner30).toHaveLength(30);
  });

  it("rotates the outermost columns and the curved thumbs", () => {
    const byIdx = (i: number) => TOTEM.positions.find((p) => p.index === i)!;
    // Row 0 col 1 (Q at index 0) splays -10
    expect(byIdx(0).rotation).toBe(-10);
    // Row 2 col 0 (extra L pinky) splays -10
    expect(byIdx(20).rotation).toBe(-10);
    // Innermost left thumb splays +30
    expect(byIdx(34).rotation).toBe(30);
    // Outer-most thumbs are flat
    expect(byIdx(32).rotation).toBeUndefined();
    expect(byIdx(37).rotation).toBeUndefined();
  });
});

describe("Layer 1 (Sym/Num) is populated for ergo presets", () => {
  it("miryoku QWERTY exposes Layer 1 with digits on row 0", () => {
    const { layers } = miryokuQwerty(CORNE_META_2, CORNE);
    expect(layers).toHaveLength(2);
    expect(layers[1]!.id).toBe(1);
    const layer1 = layers[1]!.bindings;
    // Row 0 of inner30 maps to digits N1..N0.
    const expected = ["N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9", "N0"];
    for (let i = 0; i < 10; i++) {
      const idx = CORNE_META_2.alphasInner30[i]!;
      const b = layer1[idx];
      expect(b?.kind).toBe("kp");
      if (b?.kind === "kp") expect(b.keycode).toBe(expected[i]);
    }
  });

  it("miryoku QWERTY exposes Layer 1 with punctuation on row 1", () => {
    const { layers } = miryokuQwerty(CORNE_META_2, CORNE);
    const layer1 = layers[1]!.bindings;
    const expected = [
      "GRAVE", "MINUS", "EQUAL", "LBKT", "RBKT",
      "BSLH", "SEMI", "SQT", "COMMA", "FSLH",
    ];
    for (let i = 0; i < 10; i++) {
      const idx = CORNE_META_2.alphasInner30[10 + i]!;
      const b = layer1[idx];
      expect(b?.kind).toBe("kp");
      if (b?.kind === "kp") expect(b.keycode).toBe(expected[i]);
    }
  });

  it("layer-tap thumbs all activate Layer 1 (holdParam='1')", () => {
    const { layers } = miryokuQwerty(CORNE_META_2, CORNE);
    const base = layers[0]!.bindings;
    let foundAny = false;
    for (const idx of CORNE_META_2.thumbs) {
      const b = base[idx];
      if (b?.kind === "ht" && b.defId === "lt") {
        foundAny = true;
        expect(b.holdParam).toBe("1");
      }
    }
    expect(foundAny).toBe(true);
  });
});
