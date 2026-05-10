import { z } from "zod";

export type ScenarioCategory = "typing-en" | "typing-ko" | "shortcut" | "custom";

export type Mod =
  | "LSHIFT" | "RSHIFT" | "LCTRL" | "RCTRL" | "LALT" | "RALT" | "LGUI" | "RGUI";

export type IntentStep =
  | { type: "char"; value: string }
  | { type: "shortcut"; mods: Mod[]; key: string };

export const scenarioSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["typing-en", "typing-ko", "shortcut", "custom"]),
  prompt: z.string(),
  description: z.string().optional(),
  intentSequence: z
    .array(
      z.union([
        z.object({ type: z.literal("char"), value: z.string() }),
        z.object({
          type: z.literal("shortcut"),
          mods: z.array(z.enum(["LSHIFT", "RSHIFT", "LCTRL", "RCTRL", "LALT", "RALT", "LGUI", "RGUI"])),
          key: z.string(),
        }),
      ])
    )
    .optional(),
  kind: z.enum(["single-prompt", "word-sequence", "infinite-words"]).optional(),
  words: z.array(z.string()).optional(),
  wordPool: z.array(z.string()).optional(),
  builtin: z.boolean(),
});

// Derive the Scenario type from the schema so they stay in sync, regardless of
// `exactOptionalPropertyTypes`.
export type Scenario = z.infer<typeof scenarioSchema>;
