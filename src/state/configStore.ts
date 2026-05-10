import { create } from "zustand";
import { z } from "zod";
import type { Binding, HoldTapDefinition, Layer } from "@/core/types";
import { buildDefaultQwertyBindings } from "@/layouts/qwerty60";
import { getPreset } from "@/layouts/presets";
import { load, save, type PersistKey } from "./persistence";

const KEY: PersistKey = "zts:config:v2";

type ConfigChangeReason = "user-edit" | "applied-recommendation" | "user-revert";

let configChangeListener: ((reason: ConfigChangeReason) => void) | null = null;

export function setConfigChangeListener(fn: ((reason: ConfigChangeReason) => void) | null): void {
  configChangeListener = fn;
}

// zod schemas for persistence (loose; we trust write paths)
const flavorSchema = z.enum(["hold-preferred", "balanced", "tap-preferred", "tap-unless-interrupted"]);
const htDefSchema: z.ZodType<HoldTapDefinition> = z.object({
  id: z.string(),
  displayName: z.string(),
  kind: z.enum(["mod-tap", "layer-tap"]),
  flavor: flavorSchema,
  tappingTermMs: z.number(),
  quickTapMs: z.number(),
  requirePriorIdleMs: z.number(),
  holdWhileUndecided: z.boolean(),
  holdWhileUndecidedLinger: z.boolean(),
  retroTap: z.boolean(),
  holdTriggerKeyPositions: z.array(z.number()),
  holdTriggerOnRelease: z.boolean(),
});
const bindingSchema: z.ZodType<Binding> = z.union([
  z.object({ kind: z.literal("kp"), keycode: z.string() }),
  z.object({ kind: z.literal("mo"), layer: z.number() }),
  z.object({ kind: z.literal("trans") }),
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("ht"),
    defId: z.string(),
    holdParam: z.string(),
    tapParam: z.string(),
  }),
]);
const layerSchema: z.ZodType<Layer> = z.object({
  id: z.number(),
  name: z.string(),
  bindings: z.record(z.string(), bindingSchema).transform((rec) => {
    // Convert string keys back to number keys
    const out: Record<number, Binding> = {};
    for (const [k, v] of Object.entries(rec)) out[Number(k)] = v;
    return out;
  }),
});
const stateSchema = z.object({
  holdTapDefs: z.array(htDefSchema),
  layers: z.array(layerSchema),
  layoutId: z.string(),
});

type Persisted = z.infer<typeof stateSchema>;

const DEFAULT_STATE: Persisted = {
  holdTapDefs: [
    {
      id: "hml",
      displayName: "Home-row mod (left)",
      kind: "mod-tap",
      flavor: "balanced",
      tappingTermMs: 280,
      quickTapMs: 175,
      requirePriorIdleMs: 150,
      holdWhileUndecided: false,
      holdWhileUndecidedLinger: false,
      retroTap: false,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: true,
    },
    {
      id: "hmr",
      displayName: "Home-row mod (right)",
      kind: "mod-tap",
      flavor: "balanced",
      tappingTermMs: 280,
      quickTapMs: 175,
      requirePriorIdleMs: 150,
      holdWhileUndecided: false,
      holdWhileUndecidedLinger: false,
      retroTap: false,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: true,
    },
  ],
  layers: [
    { id: 0, name: "Base", bindings: buildDefaultQwertyBindings() },
    { id: 1, name: "Layer 1", bindings: {} },
  ],
  layoutId: "qwerty-60",
};

type ConfigStore = Persisted & {
  lastAppliedSnapshot: { defId: string; def: HoldTapDefinition } | null;

  // HT def actions
  addHoldTap(def: HoldTapDefinition): void;
  updateHoldTap(id: string, patch: Partial<HoldTapDefinition>, reason?: ConfigChangeReason): void;
  removeHoldTap(id: string): void;
  // Binding actions
  setBinding(layerId: number, position: number, binding: Binding): void;
  clearBinding(layerId: number, position: number): void;
  // Layer actions
  setLayerName(id: number, name: string): void;
  // Reset
  resetAll(): void;
  importAll(s: Persisted): void;
  // Preset
  applyPreset(presetId: string): void;
  // Revert (one-step)
  revertLast(): void;
};

const initialState = load(KEY, stateSchema, DEFAULT_STATE);

export const useConfigStore = create<ConfigStore>((set, get) => {
  const persistAndReturn = <T>(updater: (s: Persisted) => Persisted): T => {
    const next = updater(get());
    save(KEY, { holdTapDefs: next.holdTapDefs, layers: next.layers, layoutId: next.layoutId });
    set(next);
    return undefined as T;
  };

  return {
    ...initialState,
    lastAppliedSnapshot: null,

    addHoldTap(def) {
      persistAndReturn<void>((s) => ({ ...s, holdTapDefs: [...s.holdTapDefs, def] }));
    },

    updateHoldTap(id, patch, reason = "user-edit") {
      const prev = get().holdTapDefs.find((d) => d.id === id);
      if (!prev) return;
      persistAndReturn<void>((s) => ({
        ...s,
        holdTapDefs: s.holdTapDefs.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
      set({ lastAppliedSnapshot: { defId: id, def: prev } });
      configChangeListener?.(reason);
    },

    removeHoldTap(id) {
      persistAndReturn<void>((s) => ({
        ...s,
        holdTapDefs: s.holdTapDefs.filter((d) => d.id !== id),
      }));
    },

    setBinding(layerId, position, binding) {
      persistAndReturn<void>((s) => ({
        ...s,
        layers: s.layers.map((l) =>
          l.id === layerId ? { ...l, bindings: { ...l.bindings, [position]: binding } } : l
        ),
      }));
    },

    clearBinding(layerId, position) {
      persistAndReturn<void>((s) => ({
        ...s,
        layers: s.layers.map((l) => {
          if (l.id !== layerId) return l;
          const next = { ...l.bindings };
          delete next[position];
          return { ...l, bindings: next };
        }),
      }));
    },

    setLayerName(id, name) {
      persistAndReturn<void>((s) => ({
        ...s,
        layers: s.layers.map((l) => (l.id === id ? { ...l, name } : l)),
      }));
    },

    resetAll() {
      persistAndReturn<void>(() => DEFAULT_STATE);
    },

    importAll(next) {
      persistAndReturn<void>(() => next);
    },

    applyPreset(presetId: string) {
      const preset = getPreset(presetId);
      if (!preset) return;
      persistAndReturn<void>((s) => ({
        ...s,
        holdTapDefs: preset.keymap.holdTapDefs,
        layers: preset.keymap.layers,
        layoutId: preset.layout.id,
      }));
    },

    revertLast() {
      const snap = get().lastAppliedSnapshot;
      if (!snap) return;
      persistAndReturn<void>((s) => ({
        ...s,
        holdTapDefs: s.holdTapDefs.map((d) => (d.id === snap.defId ? snap.def : d)),
      }));
      set({ lastAppliedSnapshot: null });
      configChangeListener?.("user-revert");
    },
  };
});

export const configStateSchema = stateSchema;
export type ConfigPersisted = Persisted;
