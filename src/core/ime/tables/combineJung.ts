import type { Jamo } from "../types";

/** Pairs of (jung1, jung2) → combined jung. Key format: "first|second". */
export const COMBINE_JUNG: Map<string, Jamo> = new Map([
  ["ㅗ|ㅏ", "ㅘ"],
  ["ㅗ|ㅐ", "ㅙ"],
  ["ㅗ|ㅣ", "ㅚ"],
  ["ㅜ|ㅓ", "ㅝ"],
  ["ㅜ|ㅔ", "ㅞ"],
  ["ㅜ|ㅣ", "ㅟ"],
  ["ㅡ|ㅣ", "ㅢ"],
]);
