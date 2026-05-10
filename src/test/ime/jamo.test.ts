import { describe, expect, it } from "vitest";
import {
  composeSyllable,
  decomposeSyllable,
  classifyJamo,
  isHangulSyllable,
} from "@/core/ime/jamo";

describe("composeSyllable", () => {
  it("composes cho+jung", () => {
    expect(composeSyllable("ㅇ", "ㅏ", null)).toBe("아");
    expect(composeSyllable("ㄱ", "ㅏ", null)).toBe("가");
  });

  it("composes cho+jung+jong", () => {
    expect(composeSyllable("ㅇ", "ㅏ", "ㄴ")).toBe("안");
    expect(composeSyllable("ㄱ", "ㅏ", "ㅂ")).toBe("갑");
    expect(composeSyllable("ㄷ", "ㅏ", "ㄺ")).toBe("닭");
    expect(composeSyllable("ㄱ", "ㅏ", "ㅄ")).toBe("값");
  });

  it("returns null when cho or jung missing", () => {
    expect(composeSyllable(null, "ㅏ", null)).toBe(null);
    expect(composeSyllable("ㅇ", null, null)).toBe(null);
  });

  it("composes compound jung", () => {
    expect(composeSyllable("ㄱ", "ㅘ", null)).toBe("과");
    expect(composeSyllable("ㄱ", "ㅢ", null)).toBe("긔");
  });
});

describe("decomposeSyllable", () => {
  it("inverts composeSyllable", () => {
    expect(decomposeSyllable("안")).toEqual({ cho: "ㅇ", jung: "ㅏ", jong: "ㄴ" });
    expect(decomposeSyllable("가")).toEqual({ cho: "ㄱ", jung: "ㅏ", jong: null });
    expect(decomposeSyllable("닭")).toEqual({ cho: "ㄷ", jung: "ㅏ", jong: "ㄺ" });
  });

  it("returns null for non-syllables", () => {
    expect(decomposeSyllable("a")).toBe(null);
    expect(decomposeSyllable("ㄱ")).toBe(null);
  });
});

describe("classifyJamo", () => {
  it("identifies vowels", () => {
    expect(classifyJamo("ㅏ")).toEqual(new Set(["jung"]));
    expect(classifyJamo("ㅢ")).toEqual(new Set(["jung"]));
  });

  it("identifies consonants that can be cho-only", () => {
    expect(classifyJamo("ㄸ")).toEqual(new Set(["cho"]));
    expect(classifyJamo("ㅃ")).toEqual(new Set(["cho"]));
  });

  it("identifies consonants that can be both cho and jong", () => {
    const r = classifyJamo("ㄴ");
    expect(r.has("cho")).toBe(true);
    expect(r.has("jong")).toBe(true);
  });
});

describe("isHangulSyllable", () => {
  it("detects syllable code points", () => {
    expect(isHangulSyllable("가")).toBe(true);
    expect(isHangulSyllable("힣")).toBe(true);
    expect(isHangulSyllable("a")).toBe(false);
    expect(isHangulSyllable("ㄱ")).toBe(false);
  });
});
