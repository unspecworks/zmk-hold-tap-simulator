import type { HoldTapDefinition, TraceEntry, HidEvent } from "@/core/types";
import type { IntentStep } from "@/scenarios/types";

export type Confidence = "low" | "medium" | "high";

export type DurationStats = {
  n: number;
  mean: number;
  p25: number;
  p50: number;
  p95: number;
  min: number;
  max: number;
};

/** Empty stats; safe value when n=0. */
export const EMPTY_STATS: DurationStats = {
  n: 0, mean: 0, p25: 0, p50: 0, p95: 0, min: 0, max: 0,
};

/**
 * Sampler for one duration distribution. Mutable record — pass to pushSample,
 * read via toStats. Capped at 1024 samples; over the cap we use Vitter's
 * Algorithm R reservoir sampling for unbiased sub-sampling.
 *
 * `count` is the *true* count (incl. items that were rejected by sampling).
 * `samples` length is `min(count, 1024)`.
 * `mean` is computed across all `count` items (Welford running mean), not just
 * the reservoir, so reporting stays accurate for n > 1024.
 */
export type ReservoirSampler = {
  count: number;
  samples: number[];
  mean: number;
  min: number;
  max: number;
};

export type ScenarioRunOutcome = {
  scenarioId: string;
  finishedAt: number;
  trace: TraceEntry[];
  intentSequence: IntentStep[] | null;
  outputHid: HidEvent[];
};

/** Signals extracted from one run. Additive — multiple runs merge by summing
 * counts and pushing raw duration samples into the window's reservoirs.
 *
 * `intentSampleCount` is the *clean* denominator for misfire rates: it counts
 * only intent steps where the produced HID hit the right key (ok or
 * tap/hold-misfire). Typos (wrong key) and skipped steps (no output group)
 * are tracked separately so they don't pollute the rate. */
export type RunSignals = {
  htDecisionCount: number;
  htDecidedAsHoldCount: number;
  htDecidedAsTapCount: number;

  intentSampleCount: number;
  tapMisfireCount: number;
  holdMisfireCount: number;
  /** Steps where the user pressed a key that doesn't match intent's expected
   * key. Excluded from intentSampleCount — typos shouldn't drive HT tuning. */
  typoCount: number;
  /** Steps with no corresponding output group (user stopped/produced fewer
   * groups than intent steps). Excluded from intentSampleCount. */
  skippedCount: number;

  holdDurationsMs: number[];
  interKeyGapsMs: number[];
  priorIdleGapsMs: number[];
  htAfterSamePositionTapMs: number[];

  sameHandOtherKeyCount: number;
  oppositeHandOtherKeyCount: number;
  positionsOfTapMisfires: number[];
};

/** Cumulative window-level signals. */
export type AggregatedSignals = {
  htDecisionCount: number;
  htDecidedAsHoldCount: number;
  htDecidedAsTapCount: number;

  intentSampleCount: number;
  tapMisfireCount: number;
  holdMisfireCount: number;
  typoCount: number;
  skippedCount: number;

  holdDuration: ReservoirSampler;
  interKeyGap: ReservoirSampler;
  priorIdleGap: ReservoirSampler;
  htAfterSamePositionTap: ReservoirSampler;

  sameHandOtherKeyCount: number;
  oppositeHandOtherKeyCount: number;
  positionsOfTapMisfires: number[];

  /** ms epoch at window creation. Compute window age as `Date.now() - windowStartedAt`. */
  windowStartedAt: number;
  completedRunCount: number;
};

export type MeasurementWindow = {
  startedAt: number;
  configHashAtStart: string;
  /**
   * Capped at 50 runs (see THRESH.maxFullTraceRuns). When the cap is
   * exceeded, the oldest runs have their `trace` and `outputHid` arrays
   * compressed to empty — counts in `signals` are preserved.
   */
  completedRuns: ScenarioRunOutcome[];
  signals: AggregatedSignals;
  dismissedRuleIds: Set<string>;
};

/** A rule that may produce a card. Pure: given signals + current def,
 * either fires or not, and (if firing) produces a card. */
export type Rule = {
  id: string;
  parameter: keyof HoldTapDefinition;
  groupId?: string;
  /** Lower priority is evaluated first. Mixed rules: 0–50. Single rules: 100+. */
  priority: number;
  appliesWhen(s: AggregatedSignals, def: HoldTapDefinition): boolean;
  /**
   * Returns the proposed value for the rule's parameter. The runtime type
   * must match `HoldTapDefinition[parameter]` — e.g. number for
   * tappingTermMs, boolean for retroTap, string for flavor. Typed as
   * `unknown` because TS can't express the parameter→type mapping cleanly;
   * `rules/index.ts` and `RecommendationCard` consumers cast as needed.
   */
  computeProposed(s: AggregatedSignals, def: HoldTapDefinition): unknown;
  reasonTemplate(s: AggregatedSignals, def: HoldTapDefinition, proposed: unknown): string;
  /** Override default per-rule. Default policy lives in rules/index.ts. */
  confidence?(n: number): Confidence;
  /** Parameters that this rule's firing should suppress single rules for. */
  suppresses?: ReadonlyArray<keyof HoldTapDefinition>;
};

export type RecommendationCard = {
  ruleId: string;
  parameter: keyof HoldTapDefinition;
  parameterDisplayName: string;
  parameterDescription: string;
  currentValue: unknown;
  proposedValue: unknown;
  reason: string;
  confidence: Confidence;
  sampleSize: number;
  groupId?: string;
};
