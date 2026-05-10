import { describe, it, expect } from "vitest";
import {
  remapIntentForPlatform,
  renderPromptForPlatform,
} from "@/scenarios/platformMapping";
import type { IntentStep } from "@/scenarios/types";

describe("remapIntentForPlatform", () => {
  it("leaves intent untouched on mac", () => {
    const intent: IntentStep[] = [{ type: "shortcut", mods: ["LGUI"], key: "S" }];
    expect(remapIntentForPlatform(intent, "mac")).toEqual(intent);
  });

  it("rewrites LGUI to LCTRL on windows", () => {
    const intent: IntentStep[] = [{ type: "shortcut", mods: ["LGUI"], key: "S" }];
    expect(remapIntentForPlatform(intent, "windows")).toEqual([
      { type: "shortcut", mods: ["LCTRL"], key: "S" },
    ]);
  });

  it("preserves Shift while rewriting Cmd→Ctrl", () => {
    const intent: IntentStep[] = [
      { type: "shortcut", mods: ["LGUI", "LSHIFT"], key: "S" },
    ];
    expect(remapIntentForPlatform(intent, "windows")).toEqual([
      { type: "shortcut", mods: ["LCTRL", "LSHIFT"], key: "S" },
    ]);
  });

  it("rewrites RGUI as well as LGUI", () => {
    const intent: IntentStep[] = [{ type: "shortcut", mods: ["RGUI"], key: "S" }];
    expect(remapIntentForPlatform(intent, "windows")).toEqual([
      { type: "shortcut", mods: ["RCTRL"], key: "S" },
    ]);
  });

  it("treats linux the same as windows (Cmd → Ctrl)", () => {
    const intent: IntentStep[] = [
      { type: "shortcut", mods: ["LGUI", "LSHIFT"], key: "S" },
    ];
    expect(remapIntentForPlatform(intent, "linux")).toEqual([
      { type: "shortcut", mods: ["LCTRL", "LSHIFT"], key: "S" },
    ]);
  });

  it("leaves char steps untouched", () => {
    const intent: IntentStep[] = [{ type: "char", value: "A" }];
    expect(remapIntentForPlatform(intent, "windows")).toEqual(intent);
  });
});

describe("renderPromptForPlatform", () => {
  it("returns the prompt as-is on mac", () => {
    expect(renderPromptForPlatform("Cmd + S", "mac")).toBe("Cmd + S");
  });

  it("rewrites Cmd to Ctrl on windows", () => {
    expect(renderPromptForPlatform("Cmd + Shift + S", "windows")).toBe(
      "Ctrl + Shift + S",
    );
  });

  it("handles multiple Cmd occurrences", () => {
    expect(renderPromptForPlatform("Cmd+A → Cmd+C → Cmd+V", "windows")).toBe(
      "Ctrl+A → Ctrl+C → Ctrl+V",
    );
  });

  it("rewrites Cmd to Ctrl on linux too", () => {
    expect(renderPromptForPlatform("Cmd + S", "linux")).toBe("Ctrl + S");
  });
});
