import { create } from "zustand";
import { createRuntime, type Runtime } from "@/core/runtime";
import { useConfigStore } from "./configStore";
import { useRecommendationStore } from "./recommendationStore";
import { resetKeyboardCapture } from "@/ui/hooks/keyboardCaptureState";
import type {
  ConfigSnapshot,
  HidEvent,
  LiveSimState,
  SimEvent,
  TraceEntry,
} from "@/core/types";
import type { IntentStep } from "@/scenarios/types";

type SimSnapshot = {
  output: HidEvent[];
  trace: TraceEntry[];
  warnings: string[];
  live: LiveSimState;
};

type SimStore = SimSnapshot & {
  activeScenarioId: string | null;

  setActiveScenario(id: string | null): void;
  feed(ev: SimEvent): void;
  tick(): void;
  reset(): void;
  applyConfig(): void; // rebuild runtime with current config; called on config edit
  completeScenarioRun(intent: IntentStep[] | null): void;
};

const EMPTY_LIVE: LiveSimState = {
  undecidedHT: null,
  lastHoldTap: null,
  capturedEventCount: 0,
  capturedEventsPreview: [],
  pressedPositions: new Set(),
  heldHoldTaps: [],
  activeLayerStack: [0],
};

let liveRuntime: Runtime | null = null;
let runtimeStartTime = 0;

function snapshotConfig(): ConfigSnapshot {
  const c = useConfigStore.getState();
  return { holdTapDefs: c.holdTapDefs, layers: c.layers, layoutId: c.layoutId };
}

function buildRuntime(): void {
  liveRuntime = createRuntime(snapshotConfig());
  runtimeStartTime = performance.now();
}

// Eagerly build the runtime so capture works from the moment the page loads.
buildRuntime();

/** Exposed so the keyboard-capture hook can compute relative timestamps. */
export function getRuntimeStartTime(): number {
  return runtimeStartTime;
}

export const useSimStore = create<SimStore>((set, get) => ({
  output: [],
  trace: [],
  warnings: [],
  live: EMPTY_LIVE,
  activeScenarioId: null,

  setActiveScenario(id) {
    if (get().activeScenarioId === id) return;
    // Switching scenarios → fresh engine state.
    resetKeyboardCapture();
    buildRuntime();
    set({
      activeScenarioId: id,
      output: [],
      trace: [],
      warnings: [],
      live: EMPTY_LIVE,
    });
  },

  feed(ev) {
    if (!liveRuntime) return;
    liveRuntime.feed(ev);
    const obs = liveRuntime.observe();
    set({
      output: obs.output,
      trace: obs.trace,
      warnings: obs.warnings,
      live: liveRuntime.live(),
    });
  },

  tick() {
    if (!liveRuntime) return;
    const tNow = performance.now() - runtimeStartTime;
    liveRuntime.tickTo(tNow);
    const obs = liveRuntime.observe();
    set({
      output: obs.output,
      trace: obs.trace,
      warnings: obs.warnings,
      live: liveRuntime.live(),
    });
  },

  reset() {
    resetKeyboardCapture();
    buildRuntime();
    set({
      output: [],
      trace: [],
      warnings: [],
      live: EMPTY_LIVE,
    });
  },

  applyConfig() {
    resetKeyboardCapture();
    buildRuntime();
    set({ output: [], trace: [], warnings: [], live: EMPTY_LIVE });
  },

  completeScenarioRun(intent) {
    const id = get().activeScenarioId;
    if (!id) return;
    const t = performance.now();
    const run = {
      scenarioId: id,
      finishedAt: t,
      trace: [...get().trace],
      intentSequence: intent,
      outputHid: [...get().output],
    };
    useRecommendationStore.getState().appendRun(run);
  },
}));
