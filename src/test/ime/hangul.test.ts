import { describe, expect, it } from "vitest";
import { HangulIC } from "@/core/ime/hangul";
import { DUBEOLSIK } from "@/core/ime/keyboards/dubeolsik";
import { COMBINE_JUNG } from "@/core/ime/tables/combineJung";
import { COMBINE_JONG } from "@/core/ime/tables/combineJong";
import { DECOMPOSE_JONG } from "@/core/ime/tables/decomposeJong";

function fresh() {
  return new HangulIC({
    keyboard: DUBEOLSIK,
    combineJung: COMBINE_JUNG,
    combineJong: COMBINE_JONG,
    decomposeJong: DECOMPOSE_JONG,
  });
}

function type(ic: HangulIC, codes: string): { commit: string; preedit: string } {
  let commit = "";
  for (const ch of codes) {
    const r = ic.process({ keycode: ch.toUpperCase(), shift: false });
    commit += r.commit;
  }
  return { commit, preedit: ic.getPreedit() };
}

describe("HangulIC — basic composition", () => {
  it("아 from D K", () => {
    expect(type(fresh(), "DK")).toEqual({ commit: "", preedit: "아" });
  });

  it("안 from D K S", () => {
    expect(type(fresh(), "DKS")).toEqual({ commit: "", preedit: "안" });
  });

  it("flushing produces commit", () => {
    const ic = fresh();
    type(ic, "DKS");
    expect(ic.flush()).toBe("안");
    expect(ic.getPreedit()).toBe("");
  });

  it("안녕 from D K S S U D — first syllable commits when ㄴ→ㅕ split happens", () => {
    const ic = fresh();
    const r = type(ic, "DKSSUD");
    expect(r.commit + r.preedit).toBe("안녕");
  });

  it("안녕하세요 — full sentence", () => {
    const ic = fresh();
    const r = type(ic, "DKSSUDGKTPDY");
    expect(r.commit + r.preedit).toBe("안녕하세요");
  });
});

describe("HangulIC — compound jong", () => {
  it("닭 from E K F R (ㄷㅏㄹㄱ → 닭)", () => {
    const r = type(fresh(), "EKFR");
    expect(r.commit + r.preedit).toBe("닭");
  });

  it("값 from R K Q T (ㄱㅏㅂㅅ → 값)", () => {
    const r = type(fresh(), "RKQT");
    expect(r.commit + r.preedit).toBe("값");
  });
});

describe("HangulIC — compound jung", () => {
  it("과 from R H K (ㄱㅗㅏ → 과)", () => {
    const r = type(fresh(), "RHK");
    expect(r.commit + r.preedit).toBe("과");
  });

  it("긔 from R M L (ㄱㅡㅣ → 긔)", () => {
    const r = type(fresh(), "RML");
    expect(r.commit + r.preedit).toBe("긔");
  });
});

describe("HangulIC — ambiguous jong split", () => {
  it("RHDL → 고이 (jong ㅇ moves to next cho, original syllable commits without it)", () => {
    // Real Korean IME (libhangul) move-semantics: when a vowel arrives after
    // a non-compound jong, the jong relocates to the next syllable as cho
    // and the leftover commits. To actually produce 공이 the user must press
    // RHDDL (two ㅇ's — one for 공's jong, one for 이's cho).
    const ic = fresh();
    const r = type(ic, "RHDL");
    expect(r.commit).toBe("고");
    expect(r.preedit).toBe("이");
  });

  it("RHDDL → 공이 (explicit cho ㅇ for 이)", () => {
    const ic = fresh();
    const r = type(ic, "RHDDL");
    expect(r.commit).toBe("공");
    expect(r.preedit).toBe("이");
  });
});

describe("HangulIC — compound jong decompose", () => {
  it("ekfr + L: ㄺ splits → ㄹ stays as 달's jong, ㄱ becomes 기's cho", () => {
    const ic = fresh();
    const r = type(ic, "EKFRL");
    expect(r.commit).toBe("달");
    expect(r.preedit).toBe("기");
  });
});

describe("HangulIC — backspace", () => {
  it("removes jong before jung before cho", () => {
    const ic = fresh();
    type(ic, "DKS");
    expect(ic.backspace()).toBe(true);
    expect(ic.getPreedit()).toBe("아");
    expect(ic.backspace()).toBe(true);
    expect(ic.getPreedit()).toBe("ㅇ");
    expect(ic.backspace()).toBe(true);
    expect(ic.getPreedit()).toBe("");
    expect(ic.backspace()).toBe(false);
  });

  it("decomposes compound jong (ㄺ → ㄹ)", () => {
    const ic = fresh();
    type(ic, "EKFR");
    expect(ic.backspace()).toBe(true);
    expect(ic.getPreedit()).toBe("달");
  });

  it("decomposes compound jung (ㅘ → ㅗ)", () => {
    const ic = fresh();
    type(ic, "RHK");
    expect(ic.backspace()).toBe(true);
    expect(ic.getPreedit()).toBe("고");
  });
});

describe("HangulIC — non-Hangul passthrough", () => {
  it("commits non-mapped keys after flushing preedit", () => {
    const ic = fresh();
    type(ic, "DK");
    const r = ic.process({ keycode: "1", shift: false });
    expect(r.commit).toBe("아1");
    expect(ic.getPreedit()).toBe("");
  });
});
