import { describe, it, expect } from "vitest";
import { buildIntentForEnglishWord } from "@/scenarios/intentForEnglishWord";

describe("buildIntentForEnglishWord", () => {
  it("uppercase letter → Shift+letter shortcut", () => {
    expect(buildIntentForEnglishWord("A")).toEqual([
      { type: "shortcut", mods: ["LSHIFT"], key: "A" },
    ]);
  });

  it("lowercase letter → plain char", () => {
    expect(buildIntentForEnglishWord("a")).toEqual([
      { type: "char", value: "A" },
    ]);
  });

  it("space → SPACE keycode", () => {
    expect(buildIntentForEnglishWord(" ")).toEqual([
      { type: "char", value: "SPACE" },
    ]);
  });

  it("Apple decomposes correctly (one Shift, four lowercase)", () => {
    expect(buildIntentForEnglishWord("Apple")).toEqual([
      { type: "shortcut", mods: ["LSHIFT"], key: "A" },
      { type: "char", value: "P" },
      { type: "char", value: "P" },
      { type: "char", value: "L" },
      { type: "char", value: "E" },
    ]);
  });

  it("New York includes a SPACE step between words", () => {
    expect(buildIntentForEnglishWord("New York")).toEqual([
      { type: "shortcut", mods: ["LSHIFT"], key: "N" },
      { type: "char", value: "E" },
      { type: "char", value: "W" },
      { type: "char", value: "SPACE" },
      { type: "shortcut", mods: ["LSHIFT"], key: "Y" },
      { type: "char", value: "O" },
      { type: "char", value: "R" },
      { type: "char", value: "K" },
    ]);
  });

  it("Shift+digit punctuation maps correctly", () => {
    expect(buildIntentForEnglishWord("!")).toEqual([
      { type: "shortcut", mods: ["LSHIFT"], key: "N1" },
    ]);
  });
});
