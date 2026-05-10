import type { Jamo, JamoRole } from "./types";

const SYLLABLE_BASE = 0xac00;
const SYLLABLE_END = 0xd7a3;
const JUNG_COUNT = 21;
const JONG_COUNT = 28;

const CHO_LIST: Jamo[] = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const JUNG_LIST: Jamo[] = [
  "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ",
  "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
];

const JONG_LIST: (Jamo | "")[] = [
  "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ",
  "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const CHO_INDEX = new Map<Jamo, number>(CHO_LIST.map((j, i) => [j, i]));
const JUNG_INDEX = new Map<Jamo, number>(JUNG_LIST.map((j, i) => [j, i]));
const JONG_INDEX = new Map<Jamo, number>(
  JONG_LIST.map((j, i) => [j, i] as const).filter(([j]) => j !== "") as [Jamo, number][]
);

export function isHangulSyllable(s: string): boolean {
  if (s.length !== 1) return false;
  const code = s.charCodeAt(0);
  return code >= SYLLABLE_BASE && code <= SYLLABLE_END;
}

export function composeSyllable(
  cho: Jamo | null,
  jung: Jamo | null,
  jong: Jamo | null
): string | null {
  if (cho === null || jung === null) return null;
  const ci = CHO_INDEX.get(cho);
  const ji = JUNG_INDEX.get(jung);
  if (ci === undefined || ji === undefined) return null;
  const jong_i = jong === null ? 0 : JONG_INDEX.get(jong);
  if (jong_i === undefined) return null;
  const code =
    SYLLABLE_BASE + ci * (JUNG_COUNT * JONG_COUNT) + ji * JONG_COUNT + jong_i;
  return String.fromCharCode(code);
}

export function decomposeSyllable(
  s: string
): { cho: Jamo; jung: Jamo; jong: Jamo | null } | null {
  if (!isHangulSyllable(s)) return null;
  const code = s.charCodeAt(0) - SYLLABLE_BASE;
  const ci = Math.floor(code / (JUNG_COUNT * JONG_COUNT));
  const ji = Math.floor((code % (JUNG_COUNT * JONG_COUNT)) / JONG_COUNT);
  const jongI = code % JONG_COUNT;
  return {
    cho: CHO_LIST[ci]!,
    jung: JUNG_LIST[ji]!,
    jong: jongI === 0 ? null : (JONG_LIST[jongI]! as Jamo),
  };
}

export function classifyJamo(j: Jamo): Set<JamoRole> {
  const out = new Set<JamoRole>();
  if (CHO_INDEX.has(j)) out.add("cho");
  if (JUNG_INDEX.has(j)) out.add("jung");
  if (JONG_INDEX.has(j)) out.add("jong");
  return out;
}
