import { z } from "zod";
import { configStateSchema, type ConfigPersisted } from "@/state/configStore";
import { customScenariosSchema } from "@/state/customScenariosStore";
import type { Scenario } from "@/scenarios/types";

export const backupSchema = z.object({
  schemaVersion: z.literal(2),
  exportedAt: z.number(),
  config: configStateSchema,
  customScenarios: customScenariosSchema,
});

export type Backup = z.infer<typeof backupSchema>;

export function serializeBackup(input: {
  config: ConfigPersisted;
  customScenarios: Scenario[];
}): string {
  const payload: Backup = {
    schemaVersion: 2,
    exportedAt: Date.now(),
    config: input.config,
    customScenarios: input.customScenarios,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(
  text: string
): { ok: true; data: Backup } | { ok: false; error: string } {
  try {
    const json = JSON.parse(text);
    const result = backupSchema.safeParse(json);
    if (!result.success) return { ok: false, error: result.error.message };
    return { ok: true, data: result.data };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
