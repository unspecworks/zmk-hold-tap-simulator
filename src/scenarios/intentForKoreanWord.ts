import { DUBEOLSIK } from "@/core/ime/keyboards/dubeolsik";
import type { IntentStep } from "@/scenarios/types";
import type { Jamo } from "@/core/ime/types";

// Build a reverse lookup: jamo → { keycode, shift }
type ReverseEntry = { keycode: string; shift: boolean };
const JAMO_TO_KEY: Map<Jamo, ReverseEntry> = (() => {
  const out = new Map<Jamo, ReverseEntry>();
  for (const [keycode, mapping] of DUBEOLSIK.table) {
    if (!out.has(mapping.plain)) out.set(mapping.plain, { keycode, shift: false });
    if (mapping.shift && !out.has(mapping.shift)) {
      out.set(mapping.shift, { keycode, shift: true });
    }
  }
  return out;
})();

const SBASE = 0xac00;
const LCOUNT = 19;
const VCOUNT = 21;
const TCOUNT = 28;
const NCOUNT = VCOUNT * TCOUNT;
const SLAST = SBASE + LCOUNT * VCOUNT * TCOUNT;

const CHO_TO_COMPAT: readonly Jamo[] = [
  "ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ",
];
const JUNG_TO_COMPAT: readonly Jamo[] = [
  "ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ",
];
const JONG_TO_COMPAT: readonly (Jamo | "")[] = [
  "","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ",
];

// Decompose composite jong/jung pairs that need two keystrokes.
const DECOMPOSE_JONG: Record<Jamo, Jamo[]> = {
  "ㄳ": ["ㄱ","ㅅ"],
  "ㄵ": ["ㄴ","ㅈ"],
  "ㄶ": ["ㄴ","ㅎ"],
  "ㄺ": ["ㄹ","ㄱ"],
  "ㄻ": ["ㄹ","ㅁ"],
  "ㄼ": ["ㄹ","ㅂ"],
  "ㄽ": ["ㄹ","ㅅ"],
  "ㄾ": ["ㄹ","ㅌ"],
  "ㄿ": ["ㄹ","ㅍ"],
  "ㅀ": ["ㄹ","ㅎ"],
  "ㅄ": ["ㅂ","ㅅ"],
};
const DECOMPOSE_JUNG: Record<Jamo, Jamo[]> = {
  "ㅘ": ["ㅗ","ㅏ"],
  "ㅙ": ["ㅗ","ㅐ"],
  "ㅚ": ["ㅗ","ㅣ"],
  "ㅝ": ["ㅜ","ㅓ"],
  "ㅞ": ["ㅜ","ㅔ"],
  "ㅟ": ["ㅜ","ㅣ"],
  "ㅢ": ["ㅡ","ㅣ"],
};

function jamoToSteps(jamo: Jamo): IntentStep[] {
  const direct = JAMO_TO_KEY.get(jamo);
  if (direct) {
    return direct.shift
      ? [{ type: "shortcut", mods: ["LSHIFT"], key: direct.keycode }]
      : [{ type: "char", value: direct.keycode }];
  }
  // Composite — decompose
  const dj = DECOMPOSE_JONG[jamo] ?? DECOMPOSE_JUNG[jamo];
  if (dj) return dj.flatMap(jamoToSteps);
  return [];
}

export function buildIntentForKoreanWord(word: string): IntentStep[] {
  const out: IntentStep[] = [];
  for (const ch of word) {
    const code = ch.codePointAt(0)!;
    if (code >= SBASE && code < SLAST) {
      const idx = code - SBASE;
      const cho = CHO_TO_COMPAT[Math.floor(idx / NCOUNT)]!;
      const jung = JUNG_TO_COMPAT[Math.floor((idx % NCOUNT) / TCOUNT)]!;
      const jong = JONG_TO_COMPAT[idx % TCOUNT]!;
      out.push(...jamoToSteps(cho));
      out.push(...jamoToSteps(jung));
      if (jong) out.push(...jamoToSteps(jong));
    } else {
      out.push({ type: "char", value: ch.toUpperCase() });
    }
  }
  return out;
}
