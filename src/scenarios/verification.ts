import type { HidEvent } from "@/core/types";
import { HangulIC } from "@/core/ime/hangul";
import { DUBEOLSIK } from "@/core/ime/keyboards/dubeolsik";
import { COMBINE_JUNG } from "@/core/ime/tables/combineJung";
import { COMBINE_JONG } from "@/core/ime/tables/combineJong";
import { DECOMPOSE_JONG } from "@/core/ime/tables/decomposeJong";

const MOD_KEYCODES = new Set([
  "LSHIFT", "RSHIFT", "LCTRL", "RCTRL", "LALT", "RALT", "LGUI", "RGUI",
  "LCTL", "LSFT", "LCMD", "LWIN", "RCTL", "RSFT", "RCMD", "RWIN",
]);

function isShift(code: string): boolean {
  return code === "LSHIFT" || code === "RSHIFT" || code === "LSFT" || code === "RSFT";
}

// ZMK keycode → unshifted character (or null for non-text keys).
const UNSHIFTED: Record<string, string> = {
  // letters
  A: "a", B: "b", C: "c", D: "d", E: "e", F: "f", G: "g", H: "h", I: "i", J: "j",
  K: "k", L: "l", M: "m", N: "n", O: "o", P: "p", Q: "q", R: "r", S: "s", T: "t",
  U: "u", V: "v", W: "w", X: "x", Y: "y", Z: "z",
  // digits
  N0: "0", N1: "1", N2: "2", N3: "3", N4: "4",
  N5: "5", N6: "6", N7: "7", N8: "8", N9: "9",
  // punctuation / symbols
  GRAVE: "`",
  MINUS: "-", EQUAL: "=",
  LBKT: "[", RBKT: "]", BSLH: "\\",
  SEMI: ";", SQT: "'",
  COMMA: ",", DOT: ".", FSLH: "/",
  // whitespace
  SPACE: " ",
  // also accept ZMK aliases
  RET: "\n", ENTER: "\n",
  TAB: "\t",
};

const SHIFTED: Record<string, string> = {
  // letters → uppercase
  A: "A", B: "B", C: "C", D: "D", E: "E", F: "F", G: "G", H: "H", I: "I", J: "J",
  K: "K", L: "L", M: "M", N: "N", O: "O", P: "P", Q: "Q", R: "R", S: "S", T: "T",
  U: "U", V: "V", W: "W", X: "X", Y: "Y", Z: "Z",
  // shifted digits
  N1: "!", N2: "@", N3: "#", N4: "$", N5: "%",
  N6: "^", N7: "&", N8: "*", N9: "(", N0: ")",
  // shifted punctuation
  GRAVE: "~",
  MINUS: "_", EQUAL: "+",
  LBKT: "{", RBKT: "}", BSLH: "|",
  SEMI: ":", SQT: "\"",
  COMMA: "<", DOT: ">", FSLH: "?",
  // whitespace unaffected by shift
  SPACE: " ",
  RET: "\n", ENTER: "\n",
  TAB: "\t",
};

function hidToChar(code: string, shifted: boolean): string | null {
  const table = shifted ? SHIFTED : UNSHIFTED;
  return table[code] ?? null;
}

/** Replace the trailing raw keycode in `commit` with its ASCII char.
 * `commit` is `HangulIC.process` output for a consumed=false event:
 * `flushedPreedit + ev.code`. We strip ev.code and substitute the ASCII
 * char (or leave the keycode if no ASCII mapping exists).
 */
function rewriteUnconsumedCommit(commit: string, code: string, shifted: boolean): string {
  const flushed = commit.slice(0, commit.length - code.length);
  const ch = hidToChar(code, shifted);
  return flushed + (ch ?? code);
}

/**
 * Converts a HID event stream into the text the host would receive (English /
 * ASCII only). Tracks shift state and applies backspace as a delete on the
 * accumulated string.
 */
export function hidToTypedString(events: HidEvent[]): string {
  const mods = new Set<string>();
  let text = "";
  for (const ev of events) {
    if (MOD_KEYCODES.has(ev.code)) {
      if (ev.kind === "press") mods.add(ev.code);
      else mods.delete(ev.code);
      continue;
    }
    if (ev.kind !== "press") continue;
    if (ev.code === "BSPC" || ev.code === "BACKSPACE") {
      text = text.slice(0, -1);
      continue;
    }
    let shifted = false;
    for (const m of mods) {
      if (isShift(m)) {
        shifted = true;
        break;
      }
    }
    const ch = hidToChar(ev.code, shifted);
    if (ch !== null) text += ch;
  }
  return text;
}

export type CharStatus = "pending" | "correct" | "wrong";

export type VerifyResult = {
  chars: { ch: string; status: CharStatus }[];
  cursorIndex: number; // current position in prompt the user is on
  isComplete: boolean; // entire prompt typed correctly
  hasErrors: boolean; // any wrong-status char in the typed range
};

/**
 * Position-by-position match between the prompt and the user's typed text.
 * Mismatches are kept visible (the prompt stays as the reference) so the user
 * can see where they went wrong; the cursor advances with each typed char.
 */
export function verifyAgainstPrompt(prompt: string, typed: string): VerifyResult {
  const chars: { ch: string; status: CharStatus }[] = [];
  let hasErrors = false;
  for (let i = 0; i < prompt.length; i++) {
    const expected = prompt[i]!;
    if (i < typed.length) {
      const ok = typed[i] === expected;
      if (!ok) hasErrors = true;
      chars.push({ ch: expected, status: ok ? "correct" : "wrong" });
    } else {
      chars.push({ ch: expected, status: "pending" });
    }
  }
  const cursorIndex = Math.min(typed.length, prompt.length);
  const isComplete = typed.length >= prompt.length;
  return { chars, cursorIndex, isComplete, hasErrors };
}

const SHIFT_KEYCODES = new Set([
  "LSHIFT", "RSHIFT", "LSFT", "RSFT",
]);

/**
 * Convert HID output to Korean text via the 두벌식 IME. Tracks shift state
 * across press/release to drive shifted lookups (e.g. ㄲ = Shift+R).
 *
 * Non-shift modifiers (LCTRL/LALT/LGUI/…) are dropped entirely: they have no
 * meaning in plain text input, and forwarding their keycodes into the IME
 * makes them surface as the literal abbreviation "LCTRL" via
 * rewriteUnconsumedCommit. Shortcut scenarios are out of scope here — their
 * verification path doesn't use this function.
 */
export function hidToKoreanString(events: HidEvent[]): string {
  const ic = new HangulIC({
    keyboard: DUBEOLSIK,
    combineJung: COMBINE_JUNG,
    combineJong: COMBINE_JONG,
    decomposeJong: DECOMPOSE_JONG,
  });
  let shift = 0;
  let commit = "";
  for (const ev of events) {
    if (SHIFT_KEYCODES.has(ev.code)) {
      shift += ev.kind === "press" ? 1 : -1;
      continue;
    }
    if (MOD_KEYCODES.has(ev.code)) continue;
    if (ev.kind !== "press") continue;
    if (ev.code === "BSPC" || ev.code === "BACKSPACE") {
      if (!ic.backspace()) commit = commit.slice(0, -1);
      continue;
    }
    const r = ic.process({ keycode: ev.code, shift: shift > 0 });
    commit += r.consumed ? r.commit : rewriteUnconsumedCommit(r.commit, ev.code, shift > 0);
  }
  commit += ic.flush();
  return commit;
}

/**
 * Pick the right HID-to-text converter based on the scenario category.
 */
export function hidToScenarioString(category: string, events: HidEvent[]): string {
  if (category === "typing-ko") return hidToKoreanString(events);
  return hidToTypedString(events);
}

/**
 * Verification input split into `committed` (confirmed text — what's actually
 * been finalised) and `preedit` (in-progress composing buffer). Only Korean
 * scenarios produce a non-empty preedit; English always commits each keypress
 * immediately.
 */
export type VerifyInput = {
  committed: string;
  preedit: string;
};

export function hidToVerifyInput(category: string, events: HidEvent[]): VerifyInput {
  if (category === "typing-ko") {
    const ic = new HangulIC({
      keyboard: DUBEOLSIK,
      combineJung: COMBINE_JUNG,
      combineJong: COMBINE_JONG,
      decomposeJong: DECOMPOSE_JONG,
    });
    let shift = 0;
    let committed = "";
    for (const ev of events) {
      if (SHIFT_KEYCODES.has(ev.code)) {
        shift += ev.kind === "press" ? 1 : -1;
        continue;
      }
      if (MOD_KEYCODES.has(ev.code)) continue;
      if (ev.kind !== "press") continue;
      if (ev.code === "BSPC" || ev.code === "BACKSPACE") {
        if (!ic.backspace()) committed = committed.slice(0, -1);
        continue;
      }
      const r = ic.process({ keycode: ev.code, shift: shift > 0 });
      committed += r.consumed ? r.commit : rewriteUnconsumedCommit(r.commit, ev.code, shift > 0);
    }
    return { committed, preedit: ic.getPreedit() };
  }
  return { committed: hidToTypedString(events), preedit: "" };
}

/**
 * Whether character-by-character verification is meaningful for this scenario.
 * Korean and shortcut scenarios produce HID that doesn't map cleanly to the
 * prompt text via simple ASCII rules.
 */
export function isVerifiableScenario(category: string): boolean {
  return category === "typing-en" || category === "typing-ko";
}
