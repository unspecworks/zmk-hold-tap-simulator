import { create } from "zustand";
import type {
  MeasurementWindow, RecommendationCard, ScenarioRunOutcome,
} from "@/core/recommendation/types";
import {
  appendRunToWindow,
  configHashOf,
  createWindow,
  withDismissedRule,
} from "@/core/recommendation/measurementWindow";
import { evaluateRules } from "@/core/recommendation/rules";
import type { HoldTapDefinition, Layer, KeyboardLayout } from "@/core/types";
import { useConfigStore, setConfigChangeListener } from "./configStore";
import { QWERTY60 } from "@/layouts/qwerty60";

export type ResetReason =
  | "config-changed"
  | "applied-recommendation"
  | "user-reset"
  | "user-revert"
  | "init";

type RecStore = {
  window: MeasurementWindow;
  cards: RecommendationCard[];
  activeDefId: string | null;

  setActiveDef(id: string | null): void;
  appendRun(run: ScenarioRunOutcome): void;
  resetWindow(reason: ResetReason): void;
  dismissRule(ruleId: string): void;
};

const POSITIONAL_SENTINEL = "OPPOSITE_HAND_POSITIONS";

function computeOppositeHandPositions(
  defId: string,
  layers: Layer[],
  layout: KeyboardLayout,
): number[] {
  // Gather all positions where this HT def is bound.
  const usedPositions: number[] = [];
  for (const layer of layers) {
    for (const [posStr, binding] of Object.entries(layer.bindings)) {
      if (binding.kind === "ht" && binding.defId === defId) {
        usedPositions.push(Number(posStr));
      }
    }
  }
  if (usedPositions.length === 0) return [];

  // Determine majority hand.
  let leftCount = 0, rightCount = 0;
  for (const pos of usedPositions) {
    const p = layout.positions.find((q) => q.index === pos);
    if (!p) continue;
    if (p.x < 6) leftCount++;
    else rightCount++;
  }
  const htHand: "L" | "R" = leftCount >= rightCount ? "L" : "R";

  // Return all positions on the opposite hand.
  return layout.positions
    .filter((p) => (p.x < 6 ? "L" : "R") !== htHand)
    .map((p) => p.index)
    .sort((a, b) => a - b);
}

function resolvePositionalSentinel(
  cards: RecommendationCard[],
  defId: string,
  layers: Layer[],
  layout: KeyboardLayout,
): RecommendationCard[] {
  return cards.map((c) => {
    if (c.proposedValue !== POSITIONAL_SENTINEL) return c;
    const positions = computeOppositeHandPositions(defId, layers, layout);
    return { ...c, proposedValue: positions };
  });
}

function recompute(
  window: MeasurementWindow,
  def: HoldTapDefinition | null,
  layers: Layer[],
  layout: KeyboardLayout,
): RecommendationCard[] {
  if (!def) return [];
  const raw = evaluateRules(window.signals, def, window.dismissedRuleIds);
  return resolvePositionalSentinel(raw, def.id, layers, layout);
}

const initialDef = useConfigStore.getState().holdTapDefs[0] ?? null;
const initialLayers = useConfigStore.getState().layers;
const initialWindow = createWindow(
  initialDef ? configHashOf(initialDef as unknown as Record<string, unknown>) : "",
  performance.now(),
);

export const useRecommendationStore = create<RecStore>((set, get) => ({
  window: initialWindow,
  cards: recompute(initialWindow, initialDef, initialLayers, QWERTY60),
  activeDefId: initialDef?.id ?? null,

  setActiveDef(id) {
    const cfg = useConfigStore.getState();
    const def = id ? (cfg.holdTapDefs.find((d) => d.id === id) ?? null) : null;
    set({ activeDefId: id, cards: recompute(get().window, def, cfg.layers, QWERTY60) });
  },

  appendRun(run) {
    const cfg = useConfigStore.getState();
    const def =
      cfg.holdTapDefs.find((d) => d.id === get().activeDefId) ??
      cfg.holdTapDefs[0] ??
      null;
    if (!def) return;
    const next = appendRunToWindow(get().window, run, QWERTY60);
    set({ window: next, cards: recompute(next, def, cfg.layers, QWERTY60) });
  },

  resetWindow(_reason) {
    const cfg = useConfigStore.getState();
    const def =
      cfg.holdTapDefs.find((d) => d.id === get().activeDefId) ??
      cfg.holdTapDefs[0] ??
      null;
    const hash = def ? configHashOf(def as unknown as Record<string, unknown>) : "";
    const next = createWindow(hash, performance.now());
    set({ window: next, cards: recompute(next, def, cfg.layers, QWERTY60) });
  },

  dismissRule(ruleId) {
    const cfg = useConfigStore.getState();
    const def =
      cfg.holdTapDefs.find((d) => d.id === get().activeDefId) ??
      cfg.holdTapDefs[0] ??
      null;
    const next = withDismissedRule(get().window, ruleId);
    set({ window: next, cards: recompute(next, def, cfg.layers, QWERTY60) });
  },
}));

setConfigChangeListener((reason) => {
  if (reason === "user-edit") useRecommendationStore.getState().resetWindow("config-changed");
  else if (reason === "applied-recommendation") useRecommendationStore.getState().resetWindow("applied-recommendation");
  else if (reason === "user-revert") useRecommendationStore.getState().resetWindow("user-revert");
});
