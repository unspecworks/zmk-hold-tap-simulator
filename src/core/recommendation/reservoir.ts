import type { DurationStats, ReservoirSampler } from "./types";
import { EMPTY_STATS } from "./types";

const CAPACITY = 1024;

export function newSampler(): ReservoirSampler {
  return { count: 0, samples: [], mean: 0, min: Infinity, max: -Infinity };
}

/** In-place push using Vitter Algorithm R for the overflow case. */
export function pushSample(s: ReservoirSampler, value: number): void {
  s.count += 1;
  // Welford running mean (over true count, not just reservoir).
  s.mean += (value - s.mean) / s.count;
  if (value < s.min) s.min = value;
  if (value > s.max) s.max = value;

  if (s.samples.length < CAPACITY) {
    s.samples.push(value);
    return;
  }
  // Reservoir full: replace at random index with probability CAPACITY/count.
  const j = Math.floor(Math.random() * s.count);
  if (j < CAPACITY) s.samples[j] = value;
}

/**
 * Snapshot the sampler as a DurationStats. `n`, `mean`, `min`, `max` are exact
 * across all pushed values. `p25`/`p50`/`p95` are reservoir-based estimates
 * once `n > 1024`.
 */
export function toStats(s: ReservoirSampler): DurationStats {
  if (s.count === 0) return EMPTY_STATS;
  const sorted = [...s.samples].sort((a, b) => a - b);
  const pick = (q: number): number => {
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)));
    return sorted[idx]!;
  };
  return {
    n: s.count,
    mean: s.mean,
    p25: pick(0.25),
    p50: pick(0.5),
    p95: pick(0.95),
    min: Number.isFinite(s.min) ? s.min : 0,
    max: Number.isFinite(s.max) ? s.max : 0,
  };
}
