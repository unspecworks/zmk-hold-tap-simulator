import { describe, expect, it } from "vitest";
import { parseHoldTriggerInput } from "@/ui/panels/keyPositionPicker.helpers";

describe("parseHoldTriggerInput", () => {
  it("parses a simple comma-separated list", () => {
    expect(parseHoldTriggerInput("16,17,18,19")).toEqual([16, 17, 18, 19]);
  });

  it("ignores trailing comma and whitespace", () => {
    expect(parseHoldTriggerInput("16, 17, 18, ")).toEqual([16, 17, 18]);
  });

  it("ignores non-numeric tokens", () => {
    expect(parseHoldTriggerInput("16,foo,18")).toEqual([16, 18]);
  });

  it("returns [] for empty input", () => {
    expect(parseHoldTriggerInput("")).toEqual([]);
    expect(parseHoldTriggerInput("   ")).toEqual([]);
    expect(parseHoldTriggerInput(",,,")).toEqual([]);
  });

  it("preserves order and duplicates as written", () => {
    expect(parseHoldTriggerInput("3,1,2,1")).toEqual([3, 1, 2, 1]);
  });
});

import { rectIntersectsKey } from "@/ui/panels/keyPositionPicker.helpers";
import type { KeyPosition } from "@/core/types";

const UNIT = 44; // 40px key + 4px gap
const GAP = 4;

function key(index: number, x: number, y: number, w = 1, h = 1): KeyPosition {
  return { index, x, y, width: w, height: h, legendQwerty: "", eventCode: "" };
}

describe("rectIntersectsKey", () => {
  it("returns true when the rect fully covers the key", () => {
    const k = key(0, 0, 0);
    expect(rectIntersectsKey({ x: 0, y: 0, w: 200, h: 200 }, k, UNIT, GAP)).toBe(true);
  });

  it("returns true when the rect overlaps a corner", () => {
    const k = key(0, 2, 1); // pixel rect: x=88..128, y=44..84
    expect(rectIntersectsKey({ x: 100, y: 60, w: 50, h: 50 }, k, UNIT, GAP)).toBe(true);
  });

  it("returns false when the rect is fully outside the key", () => {
    const k = key(0, 0, 0); // pixel rect: x=0..40, y=0..40
    expect(rectIntersectsKey({ x: 100, y: 100, w: 10, h: 10 }, k, UNIT, GAP)).toBe(false);
  });

  it("treats edge-touching as intersection", () => {
    const k = key(0, 0, 0); // pixel rect: x=0..40, y=0..40
    expect(rectIntersectsKey({ x: 40, y: 0, w: 10, h: 10 }, k, UNIT, GAP)).toBe(true);
  });

  it("respects 2u-wide keys", () => {
    const k = key(0, 0, 0, 2, 1); // pixel width: 2*44 - 4 = 84 → x=0..84
    expect(rectIntersectsKey({ x: 70, y: 10, w: 5, h: 5 }, k, UNIT, GAP)).toBe(true);
    expect(rectIntersectsKey({ x: 90, y: 10, w: 5, h: 5 }, k, UNIT, GAP)).toBe(false);
  });
});

import { classifySides } from "@/ui/panels/keyPositionPicker.helpers";

describe("classifySides", () => {
  it("splits a left/right symmetric layout via the x midline", () => {
    const positions: KeyPosition[] = [
      key(0, 0, 0), key(1, 1, 0), key(2, 2, 0), // left
      key(3, 5, 0), key(4, 6, 0), key(5, 7, 0), // right
    ];
    const { left, right } = classifySides(positions);
    expect(left.sort()).toEqual([0, 1, 2]);
    expect(right.sort()).toEqual([3, 4, 5]);
  });

  it("uses key center (x + width/2) so wide keys are placed on the side they straddle", () => {
    const positions: KeyPosition[] = [
      key(0, 0, 0, 1, 1),    // center 0.5 → left
      key(1, 4, 0, 6.25, 1), // center 7.125 → spans midline; goes to whichever side center lands on
      key(2, 12, 0, 1, 1),   // center 12.5 → right
    ];
    const { left, right } = classifySides(positions);
    // With min=0, max=13 → midline=6.5. Spacebar center=7.125 > 6.5 → right.
    expect(left).toContain(0);
    expect(right).toContain(2);
    expect(right).toContain(1);
  });

  it("returns empty arrays when given no positions", () => {
    expect(classifySides([])).toEqual({ left: [], right: [] });
  });
});
