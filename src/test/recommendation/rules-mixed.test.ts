import { describe, it, expect } from "vitest";
import {
  RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_POSITIONAL,
  RULE_FAST_FINGERS_TERM,
  RULE_FAST_FINGERS_RETRO_TAP,
  RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY,
  RULE_DECISION_STUCK,
} from "@/core/recommendation/rules/mixed";
import { freshAggregatedSignals, mergeRunIntoWindow } from "@/core/recommendation/aggregate";
import type { HoldTapDefinition } from "@/core/types";

const baseDef: HoldTapDefinition = {
  id: "hml", displayName: "x", kind: "mod-tap",
  flavor: "hold-preferred", tappingTermMs: 200, quickTapMs: -1, requirePriorIdleMs: -1,
  holdWhileUndecided: false, holdWhileUndecidedLinger: false, retroTap: false,
  holdTriggerKeyPositions: [], holdTriggerOnRelease: false,
};

describe("RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT (#11)", () => {
  it("fires when both tap and hold misfire > 10%", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 2, holdMisfireCount: 2,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT.appliesWhen(w, baseDef)).toBe(true);
    expect(RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT.computeProposed(w, baseDef)).toBe("balanced");
  });

  it("does not fire when current flavor is already balanced", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 2, holdMisfireCount: 2,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT.appliesWhen(w, { ...baseDef, flavor: "balanced" })).toBe(false);
  });
});

describe("RULE_FAST_FINGERS_*", () => {
  it("term + retro-tap pair fires together with same groupId", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 0, holdMisfireCount: 2,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [100, 110, 120, 130, 140], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_FAST_FINGERS_TERM.appliesWhen(w, baseDef)).toBe(true);
    expect(RULE_FAST_FINGERS_RETRO_TAP.appliesWhen(w, baseDef)).toBe(true);
    expect(RULE_FAST_FINGERS_TERM.groupId).toBeTruthy();
    expect(RULE_FAST_FINGERS_TERM.groupId).toBe(RULE_FAST_FINGERS_RETRO_TAP.groupId);
  });
});

describe("RULE_DECISION_STUCK (#15)", () => {
  it("fires on tap-skewed decisions and proposes hold-preferred", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 20, htDecidedAsHoldCount: 0, htDecidedAsTapCount: 20,
      intentSampleCount: 0, tapMisfireCount: 0, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    expect(RULE_DECISION_STUCK.appliesWhen(w, baseDef)).toBe(true);
    expect(RULE_DECISION_STUCK.computeProposed(w, baseDef)).toBe("hold-preferred");
  });
});

describe("other mixed rules export check", () => {
  it("RULE_HOME_ROW_MODS_*, RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY exist and have group", () => {
    expect(RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE.groupId).toBeTruthy();
    expect(RULE_HOME_ROW_MODS_CLASSIC_COMBO_POSITIONAL.groupId).toBe(RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE.groupId);
    expect(RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY.id).toBeTruthy();
  });
});
