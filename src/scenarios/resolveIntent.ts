import { BUILTIN_SCENARIOS } from "@/scenarios/builtin";
import { buildIntentForPrompt } from "@/scenarios/buildIntentForPrompt";
import { remapIntentForPlatform } from "@/scenarios/platformMapping";
import type { IntentStep, Scenario } from "@/scenarios/types";
import type { Platform } from "@/state/uiStore";

/**
 * Resolve the IntentStep[] that should be submitted with a run for the given
 * scenario, applying platform remapping for shortcut scenarios.
 *
 * Returns null when:
 * - the scenario id is unknown, or
 * - the scenario submits its own runs (word-sequence / infinite-words), or
 * - the scenario has no meaningful intent.
 */
export function resolveIntent(
  scenarioId: string | null,
  platform: Platform,
  scenarios: Scenario[] = BUILTIN_SCENARIOS,
): IntentStep[] | null {
  if (!scenarioId) return null;
  const scenario = scenarios.find((s) => s.id === scenarioId);
  if (!scenario) return null;

  if (scenario.intentSequence && scenario.intentSequence.length > 0) {
    if (scenario.category === "shortcut") {
      return remapIntentForPlatform(scenario.intentSequence, platform);
    }
    return scenario.intentSequence;
  }

  if (scenario.kind === "word-sequence" || scenario.kind === "infinite-words") {
    return null;
  }

  if (scenario.category === "typing-en" || scenario.category === "typing-ko") {
    return buildIntentForPrompt(scenario.category, scenario.prompt);
  }

  return null;
}
