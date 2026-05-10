import { describe, expect, it } from "vitest";
import { run } from "@/core/runtime";
import * as all from "./fixtures";
import type { ConfigSnapshot, HidEvent, SimEvent } from "@/core/types";

type Fixture = {
  config: ConfigSnapshot;
  events: SimEvent[];
  expected: { hid: HidEvent[] };
  skip?: boolean;
  skipReason?: string;
};

describe("ZMK regression fixtures", () => {
  for (const [key, mod] of Object.entries(all as Record<string, unknown>)) {
    const fx = mod as Partial<Fixture>;
    if (!fx.events || !fx.config || !fx.expected) continue;
    if (fx.skip) {
      it.skip(`fixture: ${key} (skipped: ${fx.skipReason ?? "unsupported"})`, () => {});
      continue;
    }
    const fixture = fx as Fixture;
    it(`fixture: ${key}`, () => {
      const result = run({ config: fixture.config, events: fixture.events });
      expect(result.output).toEqual(fixture.expected.hid);
    });
  }
});
