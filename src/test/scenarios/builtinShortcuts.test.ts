import { describe, it, expect } from "vitest";
import { BUILTIN_SCENARIOS } from "@/scenarios/builtin";
import { computeRunSignals } from "@/core/recommendation/signals";
import type { ScenarioRunOutcome } from "@/core/recommendation/types";
import type { HidEvent } from "@/core/types";
import { QWERTY60 } from "@/layouts/qwerty60";

const press = (code: string): HidEvent => ({ kind: "press", code });
const release = (code: string): HidEvent => ({ kind: "release", code });

function findShortcut(id: string) {
  const s = BUILTIN_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`scenario ${id} missing`);
  return s;
}

describe("built-in shortcut scenarios feed the recommendation engine", () => {
  it("Cmd+S has an intentSequence so resolveIntent returns it", () => {
    const s = findShortcut("builtin.shortcut.cmd-s");
    expect(s.intentSequence).toEqual([{ type: "shortcut", mods: ["LGUI"], key: "S" }]);
  });

  it("Cmd+Shift+S declares both modifiers", () => {
    const s = findShortcut("builtin.shortcut.cmd-shift-s");
    expect(s.intentSequence).toEqual([
      { type: "shortcut", mods: ["LGUI", "LSHIFT"], key: "S" },
    ]);
  });

  it("Cmd+A → Cmd+C → Cmd+V declares three sequential shortcuts", () => {
    const s = findShortcut("builtin.shortcut.acv");
    expect(s.intentSequence).toHaveLength(3);
  });

  it("a clean Cmd+S run produces no misfire under matchIntentAgainstHid", () => {
    const scenario = findShortcut("builtin.shortcut.cmd-s");
    const run: ScenarioRunOutcome = {
      scenarioId: scenario.id,
      finishedAt: 100,
      trace: [],
      intentSequence: scenario.intentSequence!,
      outputHid: [
        press("LGUI"),
        press("S"), release("S"),
        release("LGUI"),
      ],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.intentSampleCount).toBe(1);
    expect(s.holdMisfireCount).toBe(0);
    expect(s.tapMisfireCount).toBe(0);
  });

  it("a Cmd+S run where the LGUI HT decided as tap is a hold-misfire", () => {
    const scenario = findShortcut("builtin.shortcut.cmd-s");
    const run: ScenarioRunOutcome = {
      scenarioId: scenario.id,
      finishedAt: 100,
      trace: [],
      intentSequence: scenario.intentSequence!,
      // No LGUI in the output — only the tap of S leaked through.
      outputHid: [press("S"), release("S")],
    };
    const s = computeRunSignals(run, QWERTY60);
    expect(s.holdMisfireCount).toBe(1);
    expect(s.intentSampleCount).toBe(1);
  });
});
