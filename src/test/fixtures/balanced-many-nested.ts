// AUTO-GENERATED from zmk-main/app/tests/hold-tap/balanced/many-nested
// Do not edit by hand. Regenerate with: npm run import-fixtures
import type { ConfigSnapshot, SimEvent, HidEvent } from "@/core/types";

export const skip = true;
export const skipReason = "stacked nested hold-taps with overlapping captures (v1 simplification)";

export const slug = "balanced-many-nested";

export const config: ConfigSnapshot = {
  holdTapDefs: [
    {
      id: "ht_def",
      displayName: "ht_def",
      kind: "mod-tap",
      flavor: "balanced",
      tappingTermMs: 300,
      quickTapMs: -1,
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
      2: { kind: "ht", defId: "ht_def", holdParam: "LGUI", tapParam: "H" },
      3: { kind: "ht", defId: "ht_def", holdParam: "LALT", tapParam: "L" },
    },
  }],
  layoutId: "test-row",
};

export const events: SimEvent[] = [
  {
    "kind": "key_down",
    "position": 0,
    "t": 100
  },
  {
    "kind": "key_down",
    "position": 1,
    "t": 200
  },
  {
    "kind": "key_down",
    "position": 2,
    "t": 300
  },
  {
    "kind": "key_down",
    "position": 3,
    "t": 400
  },
  {
    "kind": "key_up",
    "position": 0,
    "t": 500
  },
  {
    "kind": "key_up",
    "position": 1,
    "t": 600
  },
  {
    "kind": "key_up",
    "position": 2,
    "t": 700
  },
  {
    "kind": "key_up",
    "position": 3,
    "t": 800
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
      "code": "LCTRL"
    },
    {
      "kind": "press",
      "code": "LGUI"
    },
    {
      "kind": "press",
      "code": "LALT"
    },
    {
      "kind": "release",
      "code": "LSHIFT"
    },
    {
      "kind": "release",
      "code": "LCTRL"
    },
    {
      "kind": "release",
      "code": "LGUI"
    },
    {
      "kind": "release",
      "code": "LALT"
    }
  ]
};
