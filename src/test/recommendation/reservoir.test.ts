import { describe, it, expect } from "vitest";
import {
  newSampler,
  pushSample,
  toStats,
} from "@/core/recommendation/reservoir";

describe("ReservoirSampler", () => {
  it("starts empty with EMPTY_STATS", () => {
    const s = newSampler();
    expect(s.count).toBe(0);
    expect(toStats(s).n).toBe(0);
    expect(toStats(s).p50).toBe(0);
  });

  it("under capacity stores every sample exactly", () => {
    const s = newSampler();
    [10, 20, 30, 40, 50].forEach((v) => pushSample(s, v));
    expect(s.count).toBe(5);
    expect(s.samples.length).toBe(5);
    expect(toStats(s).p50).toBe(30);
    expect(toStats(s).min).toBe(10);
    expect(toStats(s).max).toBe(50);
  });

  it("computes Welford mean and exact min/max even when reservoir overflows", () => {
    const s = newSampler();
    for (let i = 1; i <= 5000; i++) pushSample(s, i);
    expect(s.count).toBe(5000);
    expect(s.samples.length).toBe(1024);
    // mean of 1..5000 is 2500.5 (exact via Welford)
    expect(toStats(s).mean).toBeCloseTo(2500.5, 1);
    // min and max are tracked across all pushed values, not just the reservoir.
    expect(toStats(s).min).toBe(1);
    expect(toStats(s).max).toBe(5000);
  });

  it("p25/p50/p95 are increasing on a uniform distribution", () => {
    const s = newSampler();
    for (let i = 0; i < 200; i++) pushSample(s, i);
    const stats = toStats(s);
    expect(stats.p25).toBeLessThanOrEqual(stats.p50);
    expect(stats.p50).toBeLessThanOrEqual(stats.p95);
    expect(stats.p25).toBeGreaterThan(0);
    expect(stats.p95).toBeLessThan(200);
  });

  it("approximates quantiles within reasonable bounds on a uniform distribution past capacity", () => {
    const s = newSampler();
    for (let i = 0; i < 5000; i++) pushSample(s, (i * 9973) % 10000);
    const stats = toStats(s);
    expect(stats.n).toBe(5000);
    // True quantiles for uniform [0, 9999]: p25≈2500, p50≈5000, p95≈9500.
    // Reservoir sampling at capacity 1024 keeps these within ~10% with high probability.
    expect(stats.p25).toBeGreaterThan(2000);
    expect(stats.p25).toBeLessThan(3000);
    expect(stats.p50).toBeGreaterThan(4500);
    expect(stats.p50).toBeLessThan(5500);
    expect(stats.p95).toBeGreaterThan(9000);
    expect(stats.p95).toBeLessThan(10000);
  });
});
