import { describe, it, expect } from "vitest";
import { resolveIntent } from "@/scenarios/resolveIntent";
import type { Scenario } from "@/scenarios/types";

const SCENARIOS: Scenario[] = [
  {
    id: "test.shortcut.cmd-s",
    name: "Cmd+S",
    category: "shortcut",
    prompt: "Cmd + S",
    intentSequence: [{ type: "shortcut", mods: ["LGUI"], key: "S" }],
    builtin: true,
  },
  {
    id: "test.typing.hello",
    name: "Hello",
    category: "typing-en",
    prompt: "Hello",
    builtin: true,
  },
  {
    id: "test.word-seq",
    name: "Words",
    category: "typing-ko",
    kind: "word-sequence",
    prompt: "단어들",
    words: ["하나", "둘"],
    builtin: true,
  },
];

describe("resolveIntent", () => {
  it("returns the explicit intent on mac", () => {
    expect(resolveIntent("test.shortcut.cmd-s", "mac", SCENARIOS)).toEqual([
      { type: "shortcut", mods: ["LGUI"], key: "S" },
    ]);
  });

  it("remaps LGUI → LCTRL on windows for shortcut scenarios", () => {
    expect(resolveIntent("test.shortcut.cmd-s", "windows", SCENARIOS)).toEqual([
      { type: "shortcut", mods: ["LCTRL"], key: "S" },
    ]);
  });

  it("also remaps LGUI → LCTRL on linux", () => {
    expect(resolveIntent("test.shortcut.cmd-s", "linux", SCENARIOS)).toEqual([
      { type: "shortcut", mods: ["LCTRL"], key: "S" },
    ]);
  });

  it("derives intent from prompt for typing scenarios (no platform remap)", () => {
    const intent = resolveIntent("test.typing.hello", "windows", SCENARIOS);
    expect(intent).not.toBeNull();
    // Hello → Shift+H, e, l, l, o
    expect(intent!.length).toBeGreaterThan(0);
  });

  it("returns null for word-sequence scenarios so the runner submits its own intent", () => {
    expect(resolveIntent("test.word-seq", "mac", SCENARIOS)).toBeNull();
  });

  it("returns null for an unknown scenario id", () => {
    expect(resolveIntent("nonexistent", "mac", SCENARIOS)).toBeNull();
  });

  it("returns null when scenarioId is null", () => {
    expect(resolveIntent(null, "mac", SCENARIOS)).toBeNull();
  });
});
