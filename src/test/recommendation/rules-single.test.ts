import { describe, it, expect } from "vitest";
import {
  RULE_TAP_MISFIRE_RAISE_TERM,
  RULE_HOLD_MISFIRE_LOWER_TERM,
  RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP,
  RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE,
  RULE_SAME_HAND_POSITIONAL,
  RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE,
  RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE,
  RULE_QUICK_TAP_AFTER_TAP_BURST,
  RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD,
  RULE_TERM_FITS_DISTRIBUTION,
} from "@/core/recommendation/rules/single";
import { freshAggregatedSignals, mergeRunIntoWindow } from "@/core/recommendation/aggregate";
import type { HoldTapDefinition } from "@/core/types";

const baseDef: HoldTapDefinition = {
  id: "hml", displayName: "x", kind: "mod-tap",
  flavor: "balanced", tappingTermMs: 200, quickTapMs: -1, requirePriorIdleMs: -1,
  holdWhileUndecided: false, holdWhileUndecidedLinger: false, retroTap: false,
  holdTriggerKeyPositions: [], holdTriggerOnRelease: false,
};

function withHoldDurations(values: number[]) {
  let w = freshAggregatedSignals();
  return mergeRunIntoWindow(w, {
    htDecisionCount: 0, htDecidedAsHoldCount: 0, htDecidedAsTapCount: 0,
    intentSampleCount: 0, tapMisfireCount: 0, holdMisfireCount: 0,
    typoCount: 0, skippedCount: 0,
    holdDurationsMs: values, interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
    sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
  });
}

describe("RULE_TAP_MISFIRE_RAISE_TERM (#1)", () => {
  it("fires when tap misfire rate > 10% and proposes a higher term", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 2, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [200, 210, 220], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_TAP_MISFIRE_RAISE_TERM.appliesWhen(w, baseDef)).toBe(true);
    const proposed = RULE_TAP_MISFIRE_RAISE_TERM.computeProposed(w, baseDef) as number;
    expect(proposed).toBeGreaterThan(baseDef.tappingTermMs);
    expect(proposed).toBeLessThanOrEqual(400);
    expect(proposed % 10).toBe(0);
  });

  it("does not fire when misfire rate is 0%", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 5, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 0,
      intentSampleCount: 5, tapMisfireCount: 0, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [200], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_TAP_MISFIRE_RAISE_TERM.appliesWhen(w, baseDef)).toBe(false);
  });
});

describe("RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP (#3)", () => {
  it("fires when hold misfire > 15% and retroTap is off; proposes true", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 0, holdMisfireCount: 2,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP.appliesWhen(w, baseDef)).toBe(true);
    expect(RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP.computeProposed(w, baseDef)).toBe(true);
  });

  it("does not fire when retroTap is already true", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 0, holdMisfireCount: 4,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP.appliesWhen(w, { ...baseDef, retroTap: true })).toBe(false);
  });
});

describe("RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD (#9)", () => {
  it("fires for long hold durations", () => {
    const w = withHoldDurations([400, 450, 500, 600]);
    expect(RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD.appliesWhen(w, baseDef)).toBe(true);
  });
});

describe("RULE_TERM_FITS_DISTRIBUTION (#10)", () => {
  it("does not fire when current term is inside [p25, p95+80]", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 5, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 0,
      intentSampleCount: 5, tapMisfireCount: 0, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [180, 200, 220, 240, 260],
      interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_TERM_FITS_DISTRIBUTION.appliesWhen(w, { ...baseDef, tappingTermMs: 220 })).toBe(false);
  });
});

// Sanity check: the other rules export correctly.
describe("other single rules export check", () => {
  it("RULE_HOLD_MISFIRE_LOWER_TERM, RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE, RULE_SAME_HAND_POSITIONAL, RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE, RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE, RULE_QUICK_TAP_AFTER_TAP_BURST exist", () => {
    expect(RULE_HOLD_MISFIRE_LOWER_TERM.id).toBeTruthy();
    expect(RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE.id).toBeTruthy();
    expect(RULE_SAME_HAND_POSITIONAL.id).toBeTruthy();
    expect(RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE.id).toBeTruthy();
    expect(RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE.id).toBeTruthy();
    expect(RULE_QUICK_TAP_AFTER_TAP_BURST.id).toBeTruthy();
  });
});
