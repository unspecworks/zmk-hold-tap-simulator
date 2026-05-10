import type { KeyboardLayout, HidEvent } from "@/core/types";
import type { IntentStep } from "@/scenarios/types";
import type { RunSignals, ScenarioRunOutcome } from "./types";

const MOD_CODES = new Set(["LSHIFT","RSHIFT","LCTRL","RCTRL","LALT","RALT","LGUI","RGUI"]);

export function computeRunSignals(run: ScenarioRunOutcome, layout: KeyboardLayout): RunSignals {
  const out: RunSignals = {
    htDecisionCount: 0,
    htDecidedAsHoldCount: 0,
    htDecidedAsTapCount: 0,
    intentSampleCount: 0,
    tapMisfireCount: 0,
    holdMisfireCount: 0,
    typoCount: 0,
    skippedCount: 0,
    holdDurationsMs: [],
    interKeyGapsMs: [],
    priorIdleGapsMs: [],
    htAfterSamePositionTapMs: [],
    sameHandOtherKeyCount: 0,
    oppositeHandOtherKeyCount: 0,
    positionsOfTapMisfires: [],
  };

  const pressByPosition = new Map<number, number>();
  const lastTapAtPosition = new Map<number, number>();
  let lastNonModTapAt = -Infinity;
  let lastHtPressAt = -Infinity;
  let lastHtPressPos = -1;

  for (const ev of run.trace) {
    if (ev.type === "ht-press") {
      pressByPosition.set(ev.position, ev.t);
      if (lastNonModTapAt !== -Infinity) {
        out.priorIdleGapsMs.push(ev.t - lastNonModTapAt);
      }
      const lastTapHere = lastTapAtPosition.get(ev.position);
      if (lastTapHere !== undefined) {
        out.htAfterSamePositionTapMs.push(ev.t - lastTapHere);
      }
      lastHtPressAt = ev.t;
      lastHtPressPos = ev.position;
    } else if (ev.type === "decide") {
      out.htDecisionCount += 1;
      if (ev.result === "tap") {
        out.htDecidedAsTapCount += 1;
        lastTapAtPosition.set(ev.position, ev.t);
      } else if (ev.result === "hold-timer" || ev.result === "hold-interrupt") {
        out.htDecidedAsHoldCount += 1;
      }
      const pressAt = pressByPosition.get(ev.position);
      if (pressAt !== undefined) {
        out.holdDurationsMs.push(ev.t - pressAt);
        pressByPosition.delete(ev.position);
      }
    } else if (ev.type === "output") {
      if (!MOD_CODES.has(ev.hid.code) && ev.hid.kind === "press") {
        lastNonModTapAt = ev.t;
        if (lastHtPressAt > -Infinity) {
          const gap = ev.t - lastHtPressAt;
          if (gap >= 0) out.interKeyGapsMs.push(gap);
          lastHtPressAt = -Infinity;
        }
      }
    }
  }

  // Same-hand vs opposite-hand other key during HT.
  const positions = layout.positions;
  const handOf = (pos: number): "L" | "R" | null => {
    const p = positions.find((p) => p.index === pos);
    if (!p) return null;
    return p.x < 6 ? "L" : "R";
  };

  let activeHtHand: "L" | "R" | null = null;
  let activeHtPosition = -1;
  for (const ev of run.trace) {
    if (ev.type === "ht-press") {
      activeHtHand = handOf(ev.position);
      activeHtPosition = ev.position;
    } else if (ev.type === "decide") {
      activeHtHand = null;
      activeHtPosition = -1;
    } else if (
      ev.type === "output" &&
      ev.hid.kind === "press" &&
      !MOD_CODES.has(ev.hid.code) &&
      activeHtHand !== null
    ) {
      const keyPos = positions.find((p) => p.legendQwerty.toUpperCase() === ev.hid.code.toUpperCase());
      if (keyPos && keyPos.index !== activeHtPosition) {
        const oh = keyPos.x < 6 ? "L" : "R";
        if (oh === activeHtHand) out.sameHandOtherKeyCount += 1;
        else out.oppositeHandOtherKeyCount += 1;
      }
    }
  }

  // intent vs HID misfires.
  if (run.intentSequence) {
    const matches = matchIntentAgainstHid(run.intentSequence, run.outputHid);
    for (const m of matches) {
      if (m.kind === "typo") {
        out.typoCount += 1;
        continue;
      }
      if (m.kind === "skipped") {
        out.skippedCount += 1;
        continue;
      }
      // ok / tap-misfire / hold-misfire — the produced HID hit the right key,
      // so the step is a clean sample for HT decision quality.
      out.intentSampleCount += 1;
      if (m.kind === "tap-misfire") {
        out.tapMisfireCount += 1;
        if (lastHtPressPos !== -1) out.positionsOfTapMisfires.push(lastHtPressPos);
      } else if (m.kind === "hold-misfire") {
        out.holdMisfireCount += 1;
      }
    }
  }

  return out;
}

export type IntentMatchKind = "ok" | "tap-misfire" | "hold-misfire" | "typo" | "skipped";
export type Match = { kind: IntentMatchKind };

export function matchIntentAgainstHid(intent: IntentStep[], hid: HidEvent[]): Match[] {
  const out: Match[] = [];
  // Group HID events into "press groups" — each ends when all keys are released.
  const groups: HidEvent[][] = [];
  let group: HidEvent[] = [];
  const downs = new Set<string>();
  for (const e of hid) {
    group.push(e);
    if (e.kind === "press") downs.add(e.code);
    else downs.delete(e.code);
    if (downs.size === 0 && group.length > 0) {
      groups.push(group);
      group = [];
    }
  }
  if (group.length > 0) groups.push(group);

  let g = 0;
  for (const step of intent) {
    const cur = groups[g];
    if (!cur) {
      // No output group for this step — user produced fewer groups than the
      // intent demands. This is "skipped" rather than a misfire so it can't
      // skew misfire rates.
      out.push({ kind: "skipped" });
      continue;
    }
    const presses = cur.filter((e) => e.kind === "press");
    const mods = presses.filter((p) => MOD_CODES.has(p.code)).map((p) => p.code).sort();
    const keys = presses.filter((p) => !MOD_CODES.has(p.code)).map((p) => p.code);

    if (step.type === "char") {
      const expected = step.value.toUpperCase();
      if (!keys.includes(expected)) {
        // Wrong key entirely — a typo, not an HT decision problem. Excluding
        // these from misfire stats is the whole point of the classification.
        out.push({ kind: "typo" });
      } else if (mods.length === 0) {
        out.push({ kind: "ok" });
      } else {
        // Right key but unwanted modifier — a real HT tap-misfire (an HT
        // decided as hold while user intended a plain tap).
        out.push({ kind: "tap-misfire" });
      }
    } else {
      const expectedMods = [...step.mods].sort();
      const sameMods = expectedMods.length === mods.length && expectedMods.every((m, i) => mods[i] === m);
      if (!keys.includes(step.key.toUpperCase())) {
        // Wrong key — typo on the key side, regardless of whether the mods
        // matched. The HT decision for the (correct) shift HT key may have
        // been right; we just can't tell from this group.
        out.push({ kind: "typo" });
      } else if (sameMods) {
        out.push({ kind: "ok" });
      } else {
        // Right key, wrong mods — a real HT hold-misfire (an HT key the user
        // intended to hold decided as a tap, or a different mod fired).
        out.push({ kind: "hold-misfire" });
      }
    }
    g += 1;
  }
  return out;
}
