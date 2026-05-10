import type { DecisionMoment, Flavor, Status } from "./types";

// Per-flavor mapping. Missing entries mean "no change" (status stays undecided).
const FLAVOR_TABLE: Record<Flavor, Partial<Record<DecisionMoment, Status>>> = {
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

export function decideByFlavor(
  flavor: Flavor,
  moment: DecisionMoment,
  current: Status
): Status {
  if (current !== "undecided") return current;
  return FLAVOR_TABLE[flavor][moment] ?? "undecided";
}

export function decidePositional(
  status: Status,
  firstOther: number | null,
  triggerPositions: number[]
): Status {
  if (triggerPositions.length === 0) return status;
  if (firstOther === null) return status;
  if (status !== "hold-interrupt" && status !== "hold-timer") return status;
  return triggerPositions.includes(firstOther) ? status : "tap";
}

export function isQuickTap(
  htTimestamp: number,
  htPosition: number,
  cfg: { quickTapMs: number; requirePriorIdleMs: number },
  lastTapped: { position: number; timestamp: number }
): boolean {
  // Branch A: require-prior-idle (any key)
  if (
    cfg.requirePriorIdleMs >= 0 &&
    lastTapped.timestamp + cfg.requirePriorIdleMs > htTimestamp
  ) {
    return true;
  }
  // Branch B: same-position quick-tap
  if (cfg.quickTapMs >= 0) {
    return (
      lastTapped.position === htPosition &&
      lastTapped.timestamp + cfg.quickTapMs > htTimestamp
    );
  }
  return false;
}
