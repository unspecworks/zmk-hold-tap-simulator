import { describe, it, expect } from "vitest";
import {
  freshAggregatedSignals,
  mergeRunIntoWindow,
  statsFromSampler,
} from "@/core/recommendation/aggregate";
import type { RunSignals } from "@/core/recommendation/types";

const ZERO_RUN: RunSignals = {
  htDecisionCount: 0, htDecidedAsHoldCount: 0, htDecidedAsTapCount: 0,
  intentSampleCount: 0, tapMisfireCount: 0, holdMisfireCount: 0,
  typoCount: 0, skippedCount: 0,
  holdDurationsMs: [], interKeyGapsMs: [], priorIdleGapsMs: [], htAfterSamePositionTapMs: [],
  sameHandOtherKeyCount: 0, oppositeHandOtherKeyCount: 0, positionsOfTapMisfires: [],
};

describe("aggregate", () => {
  it("freshAggregatedSignals starts at zero", () => {
    const w = freshAggregatedSignals();
    expect(w.htDecisionCount).toBe(0);
    expect(statsFromSampler(w.holdDuration).n).toBe(0);
  });

  it("mergeRunIntoWindow accumulates counts and pushes durations", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, {
      ...ZERO_RUN,
      htDecisionCount: 3, htDecidedAsTapCount: 1, htDecidedAsHoldCount: 2,
      holdDurationsMs: [100, 150, 200],
    });
    w = mergeRunIntoWindow(w, {
      ...ZERO_RUN,
      htDecisionCount: 2, htDecidedAsTapCount: 2, htDecidedAsHoldCount: 0,
      holdDurationsMs: [110],
    });
    expect(w.htDecisionCount).toBe(5);
    expect(w.htDecidedAsTapCount).toBe(3);
    expect(w.htDecidedAsHoldCount).toBe(2);
    expect(statsFromSampler(w.holdDuration).n).toBe(4);
    expect(statsFromSampler(w.holdDuration).p50).toBeGreaterThan(0);
    expect(w.completedRunCount).toBe(2);
  });

  it("accumulates typoCount and skippedCount across runs", () => {
    let w = freshAggregatedSignals();
    w = mergeRunIntoWindow(w, { ...ZERO_RUN, typoCount: 2, skippedCount: 1 });
    w = mergeRunIntoWindow(w, { ...ZERO_RUN, typoCount: 3, skippedCount: 0 });
    expect(w.typoCount).toBe(5);
    expect(w.skippedCount).toBe(1);
  });

  it("preserves windowStartedAt across merges", () => {
    const w = freshAggregatedSignals();
    w.windowStartedAt = 12345;
    const w2 = mergeRunIntoWindow(w, ZERO_RUN);
    expect(w2.windowStartedAt).toBe(12345);
  });
});
