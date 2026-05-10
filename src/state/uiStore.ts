import { create } from "zustand";
import { z } from "zod";
import { load, save, type PersistKey } from "./persistence";

const KEY: PersistKey = "zts:ui:v1";
const schema = z.object({
  activeLayerId: z.number(),
  activePresetId: z.string().optional(),
  platform: z.enum(["mac", "windows", "linux"]).optional(),
});
type Persisted = z.infer<typeof schema>;
const DEFAULT: Persisted = {
  activeLayerId: 0,
  activePresetId: "ansi-60-default",
  platform: "mac",
};

const initial = load(KEY, schema, DEFAULT);

export type AppView = "simulator" | "help";
export type Platform = "mac" | "windows" | "linux";

type Store = Persisted & {
  platform: Platform;
  /** Which top-level view is shown. Not persisted — every reload starts on the
   *  simulator. */
  currentView: AppView;
  setActiveLayer(id: number): void;
  setActivePreset(id: string): void;
  setPlatform(p: Platform): void;
  setView(view: AppView): void;
};

function persistedFromState(): Persisted {
  const s = useUiStore.getState();
  return {
    activeLayerId: s.activeLayerId,
    activePresetId: s.activePresetId,
    platform: s.platform,
  };
}

export const useUiStore = create<Store>((set) => ({
  ...initial,
  activeLayerId: initial.activeLayerId,
  activePresetId: initial.activePresetId ?? "ansi-60-default",
  platform: initial.platform ?? "mac",
  currentView: "simulator",
  setActiveLayer(id) {
    set({ activeLayerId: id });
    save(KEY, persistedFromState());
  },
  setActivePreset(id) {
    set({ activePresetId: id });
    save(KEY, persistedFromState());
  },
  setPlatform(p) {
    set({ platform: p });
    save(KEY, persistedFromState());
  },
  setView(view) {
    set({ currentView: view });
  },
}));
