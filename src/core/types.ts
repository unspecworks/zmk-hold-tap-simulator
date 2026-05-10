// Pure type declarations. No imports of other src files.

export type Position = number;
export type Timestamp = number;

// ─── Behavior parameters ───────────────────────────────────
export type Flavor =
  | "hold-preferred"
  | "balanced"
  | "tap-preferred"
  | "tap-unless-interrupted";

export type Status =
  | "undecided"
  | "tap"
  | "hold-interrupt"
  | "hold-timer";

export type DecisionMoment =
  | "KEY_DOWN"
  | "KEY_UP"
  | "OTHER_KEY_DOWN"
  | "OTHER_KEY_UP"
  | "TIMER"
  | "QUICK_TAP";

// ─── Hold-Tap definition (a config template; Binding.kind="ht" references it) ──
export type HoldTapDefinition = {
  id: string;
  displayName: string;
  kind: "mod-tap" | "layer-tap";
  flavor: Flavor;
  tappingTermMs: number;
  quickTapMs: number;            // -1 = off
  requirePriorIdleMs: number;    // -1 = off
  holdWhileUndecided: boolean;
  holdWhileUndecidedLinger: boolean;
  retroTap: boolean;
  holdTriggerKeyPositions: number[];
  holdTriggerOnRelease: boolean;
};

// ─── Bindings (per-position) ───────────────────────────────
export type Binding =
  | { kind: "kp"; keycode: string }
  | { kind: "mo"; layer: number }
  | { kind: "trans" }
  | { kind: "none" }
  | {
      kind: "ht";
      defId: string;        // HoldTapDefinition.id
      holdParam: string;    // mod-tap: keycode; layer-tap: numeric layer as string
      tapParam: string;     // typically a keycode
    };

// ─── Layer + layout ────────────────────────────────────────
export type Layer = {
  id: number;
  name: string;
  bindings: Record<number, Binding>;
};

export type KeyPosition = {
  index: number;
  /** Position in 1u (= one key width) units, top-left origin. */
  x: number;
  y: number;
  width: number;   // 1u default; 2u for SPACE bars, etc.
  height: number;  // 1u default; 2u for ISO Enter (not used in v1)
  /** Splay rotation in degrees, applied around the key's geometric center.
   *  Optional: omitted for non-splayed boards. */
  rotation?: number;
  legendQwerty: string;
  eventCode: string;
};

export type KeyboardLayout = {
  id: string;
  displayName: string;
  positions: KeyPosition[];
};

// ─── Sim input/output ──────────────────────────────────────
export type SimEvent =
  | { kind: "key_down"; position: Position; t: Timestamp }
  | { kind: "key_up"; position: Position; t: Timestamp };

export type HidEvent = {
  kind: "press" | "release";
  code: string;       // "LSHIFT", "A", etc.
};

// ─── Captured event (for the runtime queue) ────────────────
export type CapturedEvent =
  | { tag: "pos"; ev: SimEvent }
  | {
      tag: "code";
      isModifier: true;
      keycode: string;
      state: "down" | "up";
      t: Timestamp;
    };

// ─── Active hold-tap (runtime instance) ────────────────────
export type ActiveHoldTap = {
  position: Position;
  paramHold: string;
  paramTap: string;
  timestamp: Timestamp;
  /** Sim-time at which the HT was resolved (status left "undecided"). undefined
   *  while still undecided. */
  decidedAt?: Timestamp | undefined;
  status: Status;
  defId: string;
  positionOfFirstOtherKey: Position | null;
  immediateHoldPressed: boolean;
};

// ─── Trace (for the dashboard) ─────────────────────────────
export type TraceEntry =
  | { type: "ht-press"; t: Timestamp; position: Position; defId: string }
  | {
      type: "decide";
      t: Timestamp;
      position: Position;
      flavor: Flavor;
      moment: DecisionMoment;
      result: Status;
    }
  | { type: "capture"; t: Timestamp; position: Position; eventKind: "down" | "up" }
  | { type: "replay"; t: Timestamp; position: Position; eventKind: "down" | "up" }
  | { type: "output"; t: Timestamp; hid: HidEvent }
  | { type: "warning"; t: Timestamp; message: string };

// ─── Runtime configuration snapshot ────────────────────────
export type ConfigSnapshot = {
  holdTapDefs: HoldTapDefinition[];
  layers: Layer[];
  layoutId: string;
};

// ─── Live view-model used by stores/UI later ───────────────
export type LiveSimState = {
  undecidedHT: ActiveHoldTap | null;
  /** Most recent HT seen (any status). Persists across decisions and releases
   *  so the dashboard can show what just happened. Cleared by reset(). */
  lastHoldTap: ActiveHoldTap | null;
  capturedEventCount: number;
  capturedEventsPreview: CapturedEvent[];
  pressedPositions: Set<Position>;
  heldHoldTaps: Position[];
  /** Active layer stack — bottom (Base) at index 0, topmost layer last. The
   *  topmost layer is what the next keypress would resolve against. UI uses
   *  this to mirror live layer changes (e.g., layer-tap holds). */
  activeLayerStack: number[];
};

// ─── Run/Runtime API surface ───────────────────────────────
export type RunInput = {
  config: ConfigSnapshot;
  events: SimEvent[];
  initialLayer?: number;
};

export type RunOutput = {
  output: HidEvent[];
  trace: TraceEntry[];
  warnings: string[];
};
