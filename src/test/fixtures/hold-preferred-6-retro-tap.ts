// AUTO-GENERATED from zmk-main/app/tests/hold-tap/hold-preferred/6-retro-tap
// Do not edit by hand. Regenerate with: npm run import-fixtures
import type { ConfigSnapshot, SimEvent, HidEvent } from "@/core/types";

export const slug = "hold-preferred-6-retro-tap";

export const config: ConfigSnapshot = {
  holdTapDefs: [
    {
      id: "ht_def",
      displayName: "ht_def",
      kind: "mod-tap",
      flavor: "hold-preferred",
      tappingTermMs: 300,
      quickTapMs: -1,
      requirePriorIdleMs: -1,
      holdWhileUndecided: false,
      holdWhileUndecidedLinger: false,
      retroTap: true,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: false,
    },
  ],
  layers: [{
    id: 0,
    name: "Base",
    bindings: {
      0: { kind: "ht", defId: "ht_def", holdParam: "LSHIFT", tapParam: "F" },
      1: { kind: "none" },
      2: { kind: "kp", keycode: "D" },
      3: { kind: "none" },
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
  },
  {
    "kind": "key_down",
    "position": 0,
    "t": 30
  },
  {
    "kind": "key_up",
    "position": 0,
    "t": 430
  },
  {
    "kind": "key_down",
    "position": 0,
    "t": 440
  },
  {
    "kind": "key_down",
    "position": 2,
    "t": 840
  },
  {
    "kind": "key_up",
    "position": 2,
    "t": 850
  },
  {
    "kind": "key_up",
    "position": 0,
    "t": 860
  }
];

export const expected: { hid: HidEvent[] } = {
  "hid": [
    {
      "kind": "press",
      "code": "F"
    },
    {
      "kind": "release",
      "code": "F"
    },
    {
      "kind": "press",
      "code": "F"
    },
    {
      "kind": "release",
      "code": "F"
    },
    {
      "kind": "press",
      "code": "LSHIFT"
    },
    {
      "kind": "press",
      "code": "D"
    },
    {
      "kind": "release",
      "code": "D"
    },
    {
      "kind": "release",
      "code": "LSHIFT"
    }
  ]
};
