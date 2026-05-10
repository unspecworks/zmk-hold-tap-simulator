import { describe, expect, it } from "vitest";
import { HangulIC } from "@/core/ime/hangul";
import { DUBEOLSIK } from "@/core/ime/keyboards/dubeolsik";
import { COMBINE_JUNG } from "@/core/ime/tables/combineJung";
import { COMBINE_JONG } from "@/core/ime/tables/combineJong";
import { DECOMPOSE_JONG } from "@/core/ime/tables/decomposeJong";

function compose(input: string, expected: string) {
  const ic = new HangulIC({
    keyboard: DUBEOLSIK,
    combineJung: COMBINE_JUNG,
    combineJong: COMBINE_JONG,
    decomposeJong: DECOMPOSE_JONG,
  });
  let commit = "";
  for (const ch of input) {
    commit += ic.process({ keycode: ch.toUpperCase(), shift: false }).commit;
  }
  commit += ic.flush();
  expect(commit).toBe(expected);
}

describe("두벌식 IME — basic words", () => {
  const cases: [string, string][] = [
    // Single syllable: ㅇ + ㅏ
    ["dk", "아"],
    // CV+jong: ㅇ + ㅏ + ㄴ
    ["dks", "안"],
    // Full sentence: 안녕하세요
    ["dkssudgktpdy", "안녕하세요"],
    // Compound jong ㅄ: ㄱ + ㅏ + ㅂ + ㅅ → 값
    ["rkqt", "값"],
    // Compound jong ㄺ: ㄷ + ㅏ + ㄹ + ㄱ → 닭
    ["ekfr", "닭"],
    // Compound jong decompose: ㄺ splits when vowel arrives —
    // ㄹ stays as 달's jong, ㄱ moves to 기's cho → 달기
    ["ekfrl", "달기"],
    // Single (non-compound) jong move: ㄱ + ㅘ + ㅇ + ㅣ.
    // ㅇ alone is not in DECOMPOSE_JONG, so the entire jong relocates to
    // the next syllable's cho. leftover commits as 과, new syllable = 이.
    // To produce 광이 the user must type RHKDDL (explicit second ㅇ).
    ["rhkdl", "과이"],
    // Compound jung ㅘ: ㄱ + ㅗ + ㅏ → 과
    ["rhk", "과"],
    // Compound jung ㅢ: ㄱ + ㅡ + ㅣ → 긔
    ["rml", "긔"],
    // Multi-syllable: ㅎ + ㅏ + ㄴ → 한, then ㄱ + ㅜ + ㄱ → 국
    ["gksrnr", "한국"],
    // T without shift = ㅅ (plain), which has both cho and jong roles.
    // After 이 (cho=ㅇ, jung=ㅣ), ㅅ attaches as jong → 잇.
    // Then d=ㅇ as next consonant: ㅅ|ㅇ has no combine entry, so 잇
    // commits and ㅇ becomes the next cho. j=ㅓ → 어. Final: 잇어.
    ["dlTdj", "잇어"],
  ];
  for (const [input, expected] of cases) {
    it(`"${input}" → "${expected}"`, () => compose(input, expected));
  }
});

describe("두벌식 IME — non-Hangul mixed", () => {
  it("flushes preedit when non-mapped key arrives", () => {
    compose("dk1", "아1");
  });
});
