import { describe, expect, it } from "vitest";
import { decideByFlavor, decidePositional, isQuickTap } from "@/core/decision";
import type { DecisionMoment, Flavor, Status } from "@/core/types";

// Truth tables transcribed from docs/03-flavors-decision-table.md §3.5
// "noop" means the moment does not change the status.
const TRUTH: Record<Flavor, Partial<Record<DecisionMoment, Status>>> = {
  "hold-preferred": {
    KEY_UP: "tap",
    OTHER_KEY_DOWN: "hold-interrupt",
    TIMER: "hold-timer",
    QUICK_TAP: "tap",
  },
  balanced: {
    KEY_UP: "tap",
    OTHER_KEY_UP: "hold-interrupt",
    TIMER: "hold-timer",
    QUICK_TAP: "tap",
  },
  "tap-preferred": {
    KEY_UP: "tap",
    TIMER: "hold-timer",
    QUICK_TAP: "tap",
  },
  "tap-unless-interrupted": {
    KEY_UP: "tap",
    OTHER_KEY_DOWN: "hold-interrupt",
    TIMER: "tap",
    QUICK_TAP: "tap",
  },
};

const ALL_MOMENTS: DecisionMoment[] = [
  "KEY_DOWN",
  "KEY_UP",
  "OTHER_KEY_DOWN",
  "OTHER_KEY_UP",
  "TIMER",
  "QUICK_TAP",
];
const ALL_FLAVORS: Flavor[] = [
  "hold-preferred",
  "balanced",
  "tap-preferred",
  "tap-unless-interrupted",
];

describe("decideByFlavor", () => {
  for (const flavor of ALL_FLAVORS) {
    for (const moment of ALL_MOMENTS) {
      const expected = TRUTH[flavor][moment] ?? "undecided";
      it(`${flavor} + ${moment} → ${expected}`, () => {
        expect(decideByFlavor(flavor, moment, "undecided")).toBe(expected);
      });
    }
  }

  it("does not change status if already decided", () => {
    expect(decideByFlavor("balanced", "TIMER", "tap")).toBe("tap");
    expect(decideByFlavor("balanced", "OTHER_KEY_UP", "hold-interrupt")).toBe(
      "hold-interrupt"
    );
  });
});

describe("decidePositional", () => {
  it("does nothing when triggerPositions is empty", () => {
    expect(decidePositional("hold-timer", 5, [])).toBe("hold-timer");
    expect(decidePositional("hold-interrupt", 5, [])).toBe("hold-interrupt");
  });

  it("does nothing when no other key has been pressed (firstOther=null)", () => {
    expect(decidePositional("hold-timer", null, [10, 11, 12])).toBe("hold-timer");
  });

  it("forces TAP when firstOther is NOT in trigger list", () => {
    expect(decidePositional("hold-interrupt", 5, [10, 11, 12])).toBe("tap");
    expect(decidePositional("hold-timer", 5, [10, 11, 12])).toBe("tap");
  });

  it("keeps the hold decision when firstOther IS in trigger list", () => {
    expect(decidePositional("hold-interrupt", 11, [10, 11, 12])).toBe(
      "hold-interrupt"
    );
    expect(decidePositional("hold-timer", 11, [10, 11, 12])).toBe("hold-timer");
  });

  it("never affects already-tap status", () => {
    expect(decidePositional("tap", 5, [10, 11, 12])).toBe("tap");
  });
});

describe("isQuickTap", () => {
  const baseCfg = { quickTapMs: 200, requirePriorIdleMs: 150 };

  it("returns false when both options are -1 (off)", () => {
    expect(
      isQuickTap(1000, 5, { quickTapMs: -1, requirePriorIdleMs: -1 }, {
        position: 5,
        timestamp: 999,
      })
    ).toBe(false);
  });

  it("returns true when prior-idle window is active (any key)", () => {
    // Last tapped at t=900, requirePriorIdle=150 ⇒ window ends at 1050
    expect(
      isQuickTap(1000, 5, baseCfg, { position: 99, timestamp: 900 })
    ).toBe(true);
  });

  it("returns false when prior-idle window has elapsed", () => {
    // Last tapped at t=800, requirePriorIdle=150 ⇒ window ends at 950 < 1000
    expect(
      isQuickTap(1000, 5, baseCfg, { position: 99, timestamp: 800 })
    ).toBe(false);
  });

  it("returns true when same-position quick-tap window is active", () => {
    // requirePriorIdle off so we test quick-tap branch in isolation.
    const cfg = { quickTapMs: 200, requirePriorIdleMs: -1 };
    expect(isQuickTap(1100, 5, cfg, { position: 5, timestamp: 950 })).toBe(true);
  });

  it("returns false when same-position quick-tap window has elapsed", () => {
    const cfg = { quickTapMs: 200, requirePriorIdleMs: -1 };
    expect(isQuickTap(1300, 5, cfg, { position: 5, timestamp: 950 })).toBe(false);
  });

  it("returns false when last tapped is a different position (quick-tap branch)", () => {
    const cfg = { quickTapMs: 200, requirePriorIdleMs: -1 };
    expect(isQuickTap(1100, 5, cfg, { position: 99, timestamp: 950 })).toBe(false);
  });

  it("prior-idle wins over quick-tap (returns true even with no position match)", () => {
    expect(
      isQuickTap(1000, 5, baseCfg, { position: 99, timestamp: 900 })
    ).toBe(true);
  });
});
