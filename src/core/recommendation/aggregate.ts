import { newSampler, pushSample, toStats } from "./reservoir";
import type {
  AggregatedSignals, DurationStats, ReservoirSampler, RunSignals,
} from "./types";

export function freshAggregatedSignals(): AggregatedSignals {
  return {
    htDecisionCount: 0,
    htDecidedAsHoldCount: 0,
    htDecidedAsTapCount: 0,
    intentSampleCount: 0,
    tapMisfireCount: 0,
    holdMisfireCount: 0,
    typoCount: 0,
    skippedCount: 0,
    holdDuration: newSampler(),
    interKeyGap: newSampler(),
    priorIdleGap: newSampler(),
    htAfterSamePositionTap: newSampler(),
    sameHandOtherKeyCount: 0,
    oppositeHandOtherKeyCount: 0,
    positionsOfTapMisfires: [],
    windowStartedAt: 0,
    completedRunCount: 0,
  };
}

export function statsFromSampler(s: ReservoirSampler): DurationStats {
  return toStats(s);
}

export function mergeRunIntoWindow(w: AggregatedSignals, r: RunSignals): AggregatedSignals {
  // Mutate in place for performance, but return for convenience.
  w.htDecisionCount += r.htDecisionCount;
  w.htDecidedAsHoldCount += r.htDecidedAsHoldCount;
  w.htDecidedAsTapCount += r.htDecidedAsTapCount;

  w.intentSampleCount += r.intentSampleCount;
  w.tapMisfireCount += r.tapMisfireCount;
  w.holdMisfireCount += r.holdMisfireCount;
  w.typoCount += r.typoCount;
  w.skippedCount += r.skippedCount;

  for (const v of r.holdDurationsMs) pushSample(w.holdDuration, v);
  for (const v of r.interKeyGapsMs) pushSample(w.interKeyGap, v);
  for (const v of r.priorIdleGapsMs) pushSample(w.priorIdleGap, v);
  for (const v of r.htAfterSamePositionTapMs) pushSample(w.htAfterSamePositionTap, v);

  w.sameHandOtherKeyCount += r.sameHandOtherKeyCount;
  w.oppositeHandOtherKeyCount += r.oppositeHandOtherKeyCount;
  w.positionsOfTapMisfires.push(...r.positionsOfTapMisfires);

  w.completedRunCount += 1;
  return w;
}
