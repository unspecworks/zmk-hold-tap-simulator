import { describe, it, expect } from "vitest";
import { evaluateRules } from "@/core/recommendation/rules";
import { freshAggregatedSignals, mergeRunIntoWindow } from "@/core/recommendation/aggregate";
import type { HoldTapDefinition } from "@/core/types";

const baseDef: HoldTapDefinition = {
  id: "hml", displayName: "x", kind: "mod-tap",
  flavor: "hold-preferred", tappingTermMs: 200, quickTapMs: -1, requirePriorIdleMs: -1,
  holdWhileUndecided: false, holdWhileUndecidedLinger: false, retroTap: false,
  holdTriggerKeyPositions: [], holdTriggerOnRelease: false,
};

describe("evaluateRules", () => {
  it("returns no cards on empty signals", () => {
    const cards = evaluateRules(freshAggregatedSignals(), baseDef, new Set());
    expect(cards).toEqual([]);
  });

  it("mixed flavor pivot suppresses the single flavor rule", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 3, holdMisfireCount: 3,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    const cards = evaluateRules(w, baseDef, new Set());
    const flavorCards = cards.filter((c) => c.parameter === "flavor");
    expect(flavorCards.length).toBe(1);
    expect(flavorCards[0]!.ruleId).toBe("bidirectional-misfire-flavor-pivot");
  });

  it("respects dismissedRuleIds", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 10, htDecidedAsHoldCount: 5, htDecidedAsTapCount: 5,
      intentSampleCount: 10, tapMisfireCount: 2, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [200, 210], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    const dismissed = new Set(["tap-misfire-raise-term"]);
    const cards = evaluateRules(w, baseDef, dismissed);
    expect(cards.find((c) => c.ruleId === "tap-misfire-raise-term")).toBeUndefined();
  });

  it("annotates cards with confidence by sample size", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 1, htDecidedAsHoldCount: 1, htDecidedAsTapCount: 0,
      intentSampleCount: 1, tapMisfireCount: 1, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [200], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
    });
    const cards = evaluateRules(w, baseDef, new Set());
    expect(cards[0]?.confidence).toBe("low");
  });
});

describe("positional sentinel", () => {
  it("RULE_SAME_HAND_POSITIONAL returns the OPPOSITE_HAND_POSITIONS sentinel string", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      htDecisionCount: 5, htDecidedAsHoldCount: 0, htDecidedAsTapCount: 5,
      intentSampleCount: 5, tapMisfireCount: 0, holdMisfireCount: 0,
      typoCount: 0, skippedCount: 0,
      holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
      sameHandOtherKeyCount: 4, oppositeHandOtherKeyCount: 1, positionsOfTapMisfires: [],
    });
    const cards = evaluateRules(w, baseDef, new Set());
    const positional = cards.find((c) => c.parameter === "holdTriggerKeyPositions");
    expect(positional).toBeDefined();
    expect(positional!.proposedValue).toBe("OPPOSITE_HAND_POSITIONS");
  });
});
