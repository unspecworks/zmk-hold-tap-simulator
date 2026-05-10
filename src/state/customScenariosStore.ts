import { create } from "zustand";
import { z } from "zod";
import { type Scenario, scenarioSchema } from "@/scenarios/types";
import { load, save, type PersistKey } from "./persistence";

const KEY: PersistKey = "zts:scenarios:custom:v1";
const arraySchema = z.array(scenarioSchema);

type Store = {
  customScenarios: Scenario[];
  add(s: Scenario): void;
  remove(id: string): void;
  importAll(s: Scenario[]): void;
};

const initial = load(KEY, arraySchema, []);

export const useCustomScenariosStore = create<Store>((set, get) => ({
  customScenarios: initial,
  add(s) {
    const next = [...get().customScenarios, s];
    save(KEY, next);
    set({ customScenarios: next });
  },
  remove(id) {
    const next = get().customScenarios.filter((s) => s.id !== id);
    save(KEY, next);
    set({ customScenarios: next });
  },
  importAll(s) {
    save(KEY, s);
    set({ customScenarios: s });
  },
}));

export const customScenariosSchema = arraySchema;
