import { describe, it, expect } from "vitest";
import { buildIntentForKoreanWord } from "@/scenarios/intentForKoreanWord";

describe("buildIntentForKoreanWord", () => {
  it("decomposes a syllable with Shift consonant — '꿈' → ㄲ ㅜ ㅁ", () => {
    const intent = buildIntentForKoreanWord("꿈");
    // ㄲ = Shift+R, ㅜ = N, ㅁ = A
    expect(intent).toEqual([
      { type: "shortcut", mods: ["LSHIFT"], key: "R" },
      { type: "char", value: "N" },
      { type: "char", value: "A" },
    ]);
  });

  it("plain syllable '안' → ㅇ ㅏ ㄴ", () => {
    const intent = buildIntentForKoreanWord("안");
    expect(intent).toEqual([
      { type: "char", value: "D" },   // ㅇ
      { type: "char", value: "K" },   // ㅏ
      { type: "char", value: "S" },   // ㄴ
    ]);
  });

  it("multi-syllable word '반짝이' decomposes left to right", () => {
    const intent = buildIntentForKoreanWord("반짝이");
    // 반 = ㅂ ㅏ ㄴ → Q K S
    // 짝 = ㅉ ㅏ ㄱ → Shift+W K R
    // 이 = ㅇ ㅣ → D L
    expect(intent).toEqual([
      { type: "char", value: "Q" },
      { type: "char", value: "K" },
      { type: "char", value: "S" },
      { type: "shortcut", mods: ["LSHIFT"], key: "W" },
      { type: "char", value: "K" },
      { type: "char", value: "R" },
      { type: "char", value: "D" },
      { type: "char", value: "L" },
    ]);
  });

  it("rejects characters not in the Hangul syllable block by emitting char untouched", () => {
    const intent = buildIntentForKoreanWord("a");
    expect(intent).toEqual([{ type: "char", value: "A" }]);
  });
});
