import { describe, it, expect } from "vitest";
import { hidToKoreanString, hidToVerifyInput } from "@/scenarios/verification";
import type { HidEvent } from "@/core/types";

const press = (code: string): HidEvent => ({ kind: "press", code });
const release = (code: string): HidEvent => ({ kind: "release", code });

describe("Korean IME — special characters get ASCII-converted", () => {
  it("hidToKoreanString converts SEMI to ';' rather than leaving 'SEMI'", () => {
    const events: HidEvent[] = [press("SEMI"), release("SEMI")];
    expect(hidToKoreanString(events)).toBe(";");
  });

  it("hidToKoreanString converts shifted N1 to '!' rather than leaving 'N1'", () => {
    const events: HidEvent[] = [
      press("LSHIFT"),
      press("N1"),
      release("N1"),
      release("LSHIFT"),
    ];
    expect(hidToKoreanString(events)).toBe("!");
  });

  it("hidToKoreanString flushes preedit then appends ASCII for an unmapped key", () => {
    // 안 (D K S) then space.  안 should commit, space should be ' '.
    const events: HidEvent[] = [
      press("D"), release("D"),
      press("K"), release("K"),
      press("S"), release("S"),
      press("SPACE"), release("SPACE"),
    ];
    expect(hidToKoreanString(events)).toBe("안 ");
  });

  it("hidToVerifyInput puts ASCII chars in committed for typing-ko", () => {
    const events: HidEvent[] = [
      press("LSHIFT"),
      press("N1"),
      release("N1"),
      release("LSHIFT"),
    ];
    const r = hidToVerifyInput("typing-ko", events);
    expect(r.committed).toBe("!");
    expect(r.preedit).toBe("");
  });

  it("hidToKoreanString drops non-shift modifiers so LCTRL doesn't surface as text", () => {
    // Simulates an HRM tap-misfire during Korean typing: an unintended LCTRL
    // press wraps the keystroke for ㅏ (K). The unwanted modifier must not
    // leak into the committed text as the literal abbreviation "LCTRL".
    const events: HidEvent[] = [
      press("LCTRL"),
      press("D"), release("D"),  // ㅇ
      press("K"), release("K"),  // ㅏ
      release("LCTRL"),
    ];
    expect(hidToKoreanString(events)).toBe("아");
  });

  it("hidToVerifyInput drops non-shift modifiers in typing-ko branch", () => {
    const events: HidEvent[] = [
      press("LALT"),
      press("D"), release("D"),
      press("K"), release("K"),
      release("LALT"),
    ];
    const r = hidToVerifyInput("typing-ko", events);
    // The preedit isn't flushed by hidToVerifyInput (the runner watches the
    // composing buffer live), so 아 sits in preedit. The point is that no
    // "LALT" leaked into either field.
    expect(r.committed + r.preedit).toBe("아");
    expect(r.committed + r.preedit).not.toContain("LALT");
  });
});
