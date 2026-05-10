import type { KeyboardLayout } from "@/core/types";
import type { MeasurementWindow, ScenarioRunOutcome } from "./types";
import { freshAggregatedSignals, mergeRunIntoWindow } from "./aggregate";
import { computeRunSignals } from "./signals";
import { THRESH } from "./thresholds";

export function createWindow(configHash: string, now: number): MeasurementWindow {
  const signals = freshAggregatedSignals();
  signals.windowStartedAt = now;
  return {
    startedAt: now,
    configHashAtStart: configHash,
    completedRuns: [],
    signals,
    dismissedRuleIds: new Set(),
  };
}

export function appendRunToWindow(
  w: MeasurementWindow,
  run: ScenarioRunOutcome,
  layout: KeyboardLayout,
): MeasurementWindow {
  const runSignals = computeRunSignals(run, layout);
  const signals = mergeRunIntoWindow(w.signals, runSignals);
  // Memory cap: keep only the last N full traces, drop older traces but keep
  // the runs themselves as stub records for the count.
  let runs = [...w.completedRuns, run];
  if (runs.length > THRESH.maxFullTraceRuns) {
    const drop = runs.length - THRESH.maxFullTraceRuns;
    runs = runs.map((r, i) =>
      i < drop ? { ...r, trace: [], outputHid: [] } : r,
    );
  }
  return { ...w, completedRuns: runs, signals };
}

export function withDismissedRule(w: MeasurementWindow, ruleId: string): MeasurementWindow {
  const next = new Set(w.dismissedRuleIds);
  next.add(ruleId);
  return { ...w, dismissedRuleIds: next };
}

export function withoutDismissedRule(w: MeasurementWindow, ruleId: string): MeasurementWindow {
  const next = new Set(w.dismissedRuleIds);
  next.delete(ruleId);
  return { ...w, dismissedRuleIds: next };
}

/** Build a stable hash for an HoldTapDefinition's option values (excluding id/displayName). */
export function configHashOf(def: { [key: string]: unknown }): string {
  const keys = [
    "kind","flavor","tappingTermMs","quickTapMs","requirePriorIdleMs",
    "holdWhileUndecided","holdWhileUndecidedLinger","retroTap",
    "holdTriggerKeyPositions","holdTriggerOnRelease",
  ];
  const parts = keys.map((k) => {
    const v = def[k];
    return Array.isArray(v) ? `[${[...v].sort((a, b) => Number(a) - Number(b)).join(",")}]` : String(v);
  });
  return parts.join("|");
}
