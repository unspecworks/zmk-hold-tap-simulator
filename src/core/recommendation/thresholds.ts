/**
 * All tunable thresholds for the recommendation engine. Centralised so
 * future tuning is one diff. Keep this file free of imports — pure data.
 */
export const THRESH = {
  // Misfire rates (proportion 0..1)
  misfireWarn: 0.10,
  misfireCrit: 0.15,
  bidirectionalMisfire: 0.10,

  // Same-hand interruptions
  sameHandPattern: 0.30,

  // Decision skew
  oneSidedDecisionHigh: 0.95,
  oneSidedDecisionLow: 0.05,

  // Hold duration cues (ms)
  holdMarathonP50: 400,
  holdShortP50: 150,

  // Prior-idle / quick-tap cues (ms)
  fastPriorIdleP25: 100,
  quickTapPatternP50: 200,

  // Term clamps
  termFloor: 150,
  termCeiling: 400,
  termFastShortMin: 120,
  termFastShortMax: 180,

  // Prior-idle clamps
  priorIdleClampMin: 100,
  priorIdleClampMax: 250,
  priorIdleHomeRowMin: 120,
  priorIdleHomeRowMax: 200,

  // quick-tap clamps
  quickTapClampMin: 100,
  quickTapClampMax: 250,

  // Confidence cutoffs (sample count)
  confLowMax: 3,
  confMediumMax: 10,

  // Window memory
  maxFullTraceRuns: 50,
} as const;

/** Round a number to nearest multiple of `step`. */
export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Clamp `n` to [lo, hi]. */
export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
