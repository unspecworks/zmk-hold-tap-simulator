import type { IntentStep } from "@/scenarios/types";

/**
 * Convert an English/ASCII word or short phrase into the IntentStep sequence
 * the user is expected to type. Each character becomes one step; uppercase
 * letters become a Shift+letter shortcut, lowercase / digits / space become
 * plain char steps. Punctuation that requires Shift on a US ANSI layout is
 * encoded as a Shift+keycode shortcut.
 */
export function buildIntentForEnglishWord(text: string): IntentStep[] {
  const out: IntentStep[] = [];
  for (const ch of text) {
    const step = charToStep(ch);
    if (step) out.push(step);
  }
  return out;
}

/** Returns null for characters we can't map (silently dropped from intent). */
function charToStep(ch: string): IntentStep | null {
  if (ch === " ") return { type: "char", value: "SPACE" };
  if (ch === "\t") return { type: "char", value: "TAB" };
  if (ch === "\n") return { type: "char", value: "ENTER" };

  // Uppercase letter → Shift+letter
  if (ch >= "A" && ch <= "Z") {
    return { type: "shortcut", mods: ["LSHIFT"], key: ch };
  }
  // Lowercase letter → plain letter (HID code is the uppercase form)
  if (ch >= "a" && ch <= "z") {
    return { type: "char", value: ch.toUpperCase() };
  }
  // Digits → N0..N9
  if (ch >= "0" && ch <= "9") {
    return { type: "char", value: `N${ch}` };
  }

  // Unshifted punctuation (US ANSI) → plain char
  const unshifted: Record<string, string> = {
    "`": "GRAVE", "-": "MINUS", "=": "EQUAL",
    "[": "LBKT", "]": "RBKT", "\\": "BSLH",
    ";": "SEMI", "'": "SQT",
    ",": "COMMA", ".": "DOT", "/": "FSLH",
  };
  if (ch in unshifted) {
    return { type: "char", value: unshifted[ch]! };
  }

  // Shifted punctuation → Shift+keycode
  const shifted: Record<string, string> = {
    "~": "GRAVE",
    "!": "N1", "@": "N2", "#": "N3", "$": "N4", "%": "N5",
    "^": "N6", "&": "N7", "*": "N8", "(": "N9", ")": "N0",
    "_": "MINUS", "+": "EQUAL",
    "{": "LBKT", "}": "RBKT", "|": "BSLH",
    ":": "SEMI", "\"": "SQT",
    "<": "COMMA", ">": "DOT", "?": "FSLH",
  };
  if (ch in shifted) {
    return { type: "shortcut", mods: ["LSHIFT"], key: shifted[ch]! };
  }

  return null;
}
