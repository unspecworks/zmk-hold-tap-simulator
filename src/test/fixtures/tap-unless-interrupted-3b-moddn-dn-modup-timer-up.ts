// AUTO-GENERATED from zmk-main/app/tests/hold-tap/tap-unless-interrupted/3b-moddn-dn-modup-timer-up
// Do not edit by hand. Regenerate with: npm run import-fixtures
import type { ConfigSnapshot, SimEvent, HidEvent } from "@/core/types";

export const skip = true;
export const skipReason = "modifier release capture/replay during undecided HT not yet implemented (Task 16+ follow-up)";

export const slug = "tap-unless-interrupted-3b-moddn-dn-modup-timer-up";

export const config: ConfigSnapshot = {
  holdTapDefs: [
    {
      id: "ht_def",
      displayName: "ht_def",
      kind: "mod-tap",
      flavor: "tap-unless-interrupted",
      tappingTermMs: 300,
      quickTapMs: 200,
      requirePriorIdleMs: -1,
      holdWhileUndecided: false,
      holdWhileUndecidedLinger: false,
      retroTap: false,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: false,
    },
  ],
  layers: [{
    id: 0,
    name: "Base",
    bindings: {
      0: { kind: "ht", defId: "ht_def", holdParam: "LSHIFT", tapParam: "F" },
      1: { kind: "ht", defId: "ht_def", holdParam: "LCTRL", tapParam: "J" },
      2: { kind: "kp", keycode: "D" },
      3: { kind: "kp", keycode: "RCTRL" },
    },
  }],
  layoutId: "test-row",
};

export const events: SimEvent[] = [
  {
    "kind": "key_down",
    "position": 3,
    "t": 10
  },
  {
    "kind": "key_down",
    "position": 0,
    "t": 20
  },
  {
    "kind": "key_up",
    "position": 3,
    "t": 70
  },
  {
    "kind": "key_up",
    "position": 0,
    "t": 370
  }
];

export const expected: { hid: HidEvent[] } = {
  "hid": [
    {
      "kind": "press",
      "code": "RCTRL"
    },
    {
      "kind": "press",
      "code": "F"
    },
    {
      "kind": "release",
      "code": "RCTRL"
    },
    {
      "kind": "release",
      "code": "F"
    }
  ]
};
