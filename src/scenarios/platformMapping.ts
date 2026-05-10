import type { IntentStep, Mod } from "@/scenarios/types";
import type { Platform } from "@/state/uiStore";

/**
 * Built-in shortcut scenarios encode their primary modifier as LGUI (the Mac
 * convention — Cmd+S, Cmd+Shift+S, …). On Windows and Linux the equivalent
 * shortcut uses Ctrl, so we remap LGUI → LCTRL (and RGUI → RCTRL) for
 * non-Mac platforms. Other modifiers (Shift, Alt) stay put.
 */
export function remapIntentForPlatform(
  intent: IntentStep[],
  platform: Platform
): IntentStep[] {
  if (platform === "mac") return intent;
  return intent.map((step) => {
    if (step.type !== "shortcut") return step;
    const mods: Mod[] = step.mods.map((m) => {
      if (m === "LGUI") return "LCTRL";
      if (m === "RGUI") return "RCTRL";
      return m;
    });
    return { type: "shortcut", mods, key: step.key };
  });
}

/**
 * Render-time substitution for the prompt label. The static prompt text reads
 * "Cmd+S" but on Windows / Linux we display "Ctrl+S" to match what the user
 * is actually meant to press. Cosmetic only — matching is driven by intent.
 */
export function renderPromptForPlatform(prompt: string, platform: Platform): string {
  if (platform === "mac") return prompt;
  return prompt.replace(/Cmd/g, "Ctrl");
}
