import type { Jamo } from "../types";

/** Pairs of (jong1, jong2) → combined jong. */
export const COMBINE_JONG: Map<string, Jamo> = new Map([
  ["ㄱ|ㅅ", "ㄳ"],
  ["ㄴ|ㅈ", "ㄵ"],
  ["ㄴ|ㅎ", "ㄶ"],
  ["ㄹ|ㄱ", "ㄺ"],
  ["ㄹ|ㅁ", "ㄻ"],
  ["ㄹ|ㅂ", "ㄼ"],
  ["ㄹ|ㅅ", "ㄽ"],
  ["ㄹ|ㅌ", "ㄾ"],
  ["ㄹ|ㅍ", "ㄿ"],
  ["ㄹ|ㅎ", "ㅀ"],
  ["ㅂ|ㅅ", "ㅄ"],
]);
