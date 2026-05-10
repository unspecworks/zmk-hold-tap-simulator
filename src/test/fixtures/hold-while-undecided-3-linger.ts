// AUTO-GENERATED from zmk-main/app/tests/hold-tap/hold-while-undecided/3-linger
// Do not edit by hand. Regenerate with: npm run import-fixtures
import type { ConfigSnapshot, SimEvent, HidEvent } from "@/core/types";

export const slug = "hold-while-undecided-3-linger";

export const config: ConfigSnapshot = {
  holdTapDefs: [
    {
      id: "ht_def",
      displayName: "ht_def",
      kind: "mod-tap",
      flavor: "balanced",
      tappingTermMs: 100,
      quickTapMs: 300,
      requirePriorIdleMs: -1,
      holdWhileUndecided: true,
      holdWhileUndecidedLinger: true,
      retroTap: false,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: false,
    },
  ],
  layers: [{
    id: 0,
    name: "Base",
    bindings: {
      0: { kind: "ht", defId: "ht_def", holdParam: "LSHIFT", tapParam: "A" },
      1: { kind: "ht", defId: "ht_def", holdParam: "LCTRL", tapParam: "B" },
      2: { kind: "kp", keycode: "D" },
      3: { kind: "kp", keycode: "RCTRL" },
    },
  }],
  layoutId: "test-row",
};

export const events: SimEvent[] = [
  {
    "kind": "key_down",
    "position": 0,
    "t": 10
  },
  {
    "kind": "key_up",
    "position": 0,
    "t": 20
  }
];

export const expected: { hid: HidEvent[] } = {
  "hid": [
    {
      "kind": "press",
      "code": "LSHIFT"
    },
    {
      "kind": "press",
      "code": "A"
    },
    {
      "kind": "release",
      "code": "A"
    },
    {
      "kind": "release",
      "code": "LSHIFT"
    }
  ]
};
