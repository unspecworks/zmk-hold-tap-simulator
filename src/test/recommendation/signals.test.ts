import { describe, it, expect } from "vitest";
import { computeRunSignals } from "@/core/recommendation/signals";
import type { ScenarioRunOutcome } from "@/core/recommendation/types";
import type { TraceEntry } from "@/core/types";
import { QWERTY60 } from "@/layouts/qwerty60";

function htDecide(t: number, position: number, result: "tap" | "hold-timer" | "hold-interrupt"): TraceEntry {
  return { type: "decide", t, position, flavor: "balanced", moment: "TIMER", result };
}
function htPress(t: number, position: number, defId = "hml"): TraceEntry {
  return { type: "ht-press", t, position, defId };
}

describe("computeRunSignals", () => {
  it("counts HT decisions and breaks them down by tap vs hold", () => {
    const trace: TraceEntry[] = [
      htPress(0, 0),
      htDecide(50, 0, "tap"),
      htPress(100, 0),
      htDecide(220, 0, "hold-timer"),
    ];
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 300, trace,
      intentSequence: null, outputHid: [],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.htDecisionCount).toBe(2);
    expect(s.htDecidedAsTapCount).toBe(1);
    expect(s.htDecidedAsHoldCount).toBe(1);
  });

  it("collects holdDurationsMs as ht-press → matching decision interval", () => {
    const trace: TraceEntry[] = [
      htPress(0, 0),
      htDecide(180, 0, "hold-timer"),
      htPress(500, 1),
      htDecide(630, 1, "hold-interrupt"),
    ];
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 700, trace,
      intentSequence: null, outputHid: [],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.holdDurationsMs.sort()).toEqual([130, 180]);
  });

  it("counts a tap-misfire when intent says char-only but a hold modifier was emitted", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [htPress(0, 30), htDecide(8, 30, "hold-interrupt")],
      intentSequence: [{ type: "char", value: "A" }],
      outputHid: [
        { kind: "press", code: "LSHIFT" },
        { kind: "press", code: "A" },
        { kind: "release", code: "A" },
        { kind: "release", code: "LSHIFT" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.tapMisfireCount).toBe(1);
    expect(s.intentSampleCount).toBe(1);
  });

  it("counts a hold-misfire when intent says shortcut but only the key fired", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [htPress(0, 30), htDecide(40, 30, "tap")],
      intentSequence: [{ type: "shortcut", mods: ["LSHIFT"], key: "A" }],
      outputHid: [
        { kind: "press", code: "A" },
        { kind: "release", code: "A" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.holdMisfireCount).toBe(1);
  });

  it("returns a zero RunSignals for an empty trace", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 0, trace: [], intentSequence: null, outputHid: [],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.htDecisionCount).toBe(0);
    expect(s.holdDurationsMs).toEqual([]);
  });

  it("classifies a wrong-key press for char intent as a typo, not a tap-misfire", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [],
      // User intended to type 'A' but actually pressed 'B' — pure typo, not an HT issue.
      intentSequence: [{ type: "char", value: "A" }],
      outputHid: [
        { kind: "press", code: "B" },
        { kind: "release", code: "B" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.tapMisfireCount).toBe(0);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.typoCount).toBe(1);
    expect(s.intentSampleCount).toBe(0);
  });

  it("classifies a wrong-key press for shortcut intent as a typo, not a hold-misfire", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [],
      // User intended Shift+H but typed Shift+J — held shift correctly, just wrong key.
      intentSequence: [{ type: "shortcut", mods: ["LSHIFT"], key: "H" }],
      outputHid: [
        { kind: "press", code: "LSHIFT" },
        { kind: "press", code: "J" },
        { kind: "release", code: "J" },
        { kind: "release", code: "LSHIFT" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.tapMisfireCount).toBe(0);
    expect(s.typoCount).toBe(1);
    expect(s.intentSampleCount).toBe(0);
  });

  it("classifies a missing output group as skipped, not a misfire", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [],
      // Two intent steps but only one output group — second step has no group.
      intentSequence: [
        { type: "char", value: "A" },
        { type: "char", value: "B" },
      ],
      outputHid: [
        { kind: "press", code: "A" },
        { kind: "release", code: "A" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.skippedCount).toBe(1);
    expect(s.tapMisfireCount).toBe(0);
    expect(s.holdMisfireCount).toBe(0);
    // Only the matched step contributes to intentSampleCount.
    expect(s.intentSampleCount).toBe(1);
  });

  it("matches a single-modifier shortcut intent (Cmd+S) against the right HID", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 100,
      trace: [],
      intentSequence: [{ type: "shortcut", mods: ["LGUI"], key: "S" }],
      outputHid: [
        { kind: "press", code: "LGUI" },
        { kind: "press", code: "S" },
        { kind: "release", code: "S" },
        { kind: "release", code: "LGUI" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.intentSampleCount).toBe(1);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.tapMisfireCount).toBe(0);
    expect(s.typoCount).toBe(0);
  });

  it("matches a multi-modifier shortcut intent (Cmd+Shift+S) regardless of mod ordering", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 100,
      trace: [],
      intentSequence: [{ type: "shortcut", mods: ["LGUI", "LSHIFT"], key: "S" }],
      outputHid: [
        // Mods pressed in the opposite order from intent — sameMods compares
        // sorted lists so the order shouldn't matter.
        { kind: "press", code: "LSHIFT" },
        { kind: "press", code: "LGUI" },
        { kind: "press", code: "S" },
        { kind: "release", code: "S" },
        { kind: "release", code: "LGUI" },
        { kind: "release", code: "LSHIFT" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.intentSampleCount).toBe(1);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.tapMisfireCount).toBe(0);
  });

  it("matches a sequence of shortcut intents (Cmd+A → Cmd+C → Cmd+V)", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 300,
      trace: [],
      intentSequence: [
        { type: "shortcut", mods: ["LGUI"], key: "A" },
        { type: "shortcut", mods: ["LGUI"], key: "C" },
        { type: "shortcut", mods: ["LGUI"], key: "V" },
      ],
      outputHid: [
        { kind: "press", code: "LGUI" }, { kind: "press", code: "A" },
        { kind: "release", code: "A" }, { kind: "release", code: "LGUI" },
        { kind: "press", code: "LGUI" }, { kind: "press", code: "C" },
        { kind: "release", code: "C" }, { kind: "release", code: "LGUI" },
        { kind: "press", code: "LGUI" }, { kind: "press", code: "V" },
        { kind: "release", code: "V" }, { kind: "release", code: "LGUI" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.intentSampleCount).toBe(3);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.tapMisfireCount).toBe(0);
  });

  it("flags a hold-misfire when the modifier didn't fire for a shortcut intent", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 100,
      trace: [],
      // Intent: Cmd+S. Output: just S — the LGUI HT decided as tap (no hold).
      intentSequence: [{ type: "shortcut", mods: ["LGUI"], key: "S" }],
      outputHid: [
        { kind: "press", code: "S" },
        { kind: "release", code: "S" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.holdMisfireCount).toBe(1);
    expect(s.intentSampleCount).toBe(1);
  });

  it("excludes typos from intentSampleCount so misfire rates aren't diluted by mistypes", () => {
    const run: ScenarioRunOutcome = {
      scenarioId: "x", finishedAt: 30,
      trace: [
        { type: "ht-press", t: 0, position: 30, defId: "hml" },
        { type: "decide", t: 8, position: 30, flavor: "balanced", moment: "OTHER_KEY_DOWN", result: "hold-interrupt" },
      ],
      // Two intent steps. First: tap-misfire (real HT issue). Second: typo (wrong key).
      // Without the typo separation, intentSampleCount would be 2 and rate 50%; with it, 1 and 100%.
      intentSequence: [
        { type: "char", value: "A" },
        { type: "char", value: "B" },
      ],
      outputHid: [
        { kind: "press", code: "LSHIFT" },
        { kind: "press", code: "A" },
        { kind: "release", code: "A" },
        { kind: "release", code: "LSHIFT" },
        { kind: "press", code: "C" },
        { kind: "release", code: "C" },
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.tapMisfireCount).toBe(1);
    expect(s.typoCount).toBe(1);
    expect(s.intentSampleCount).toBe(1);
  });
});
