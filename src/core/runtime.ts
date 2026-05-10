import type {
  ActiveHoldTap,
  Binding,
  ConfigSnapshot,
  DecisionMoment,
  HidEvent,
  HoldTapDefinition,
  Position,
  RunInput,
  RunOutput,
  SimEvent,
  Status,
  Timestamp,
  TraceEntry,
} from "./types";
import { decideByFlavor, decidePositional, isQuickTap } from "./decision";
import { CaptureQueue } from "./eventQueue";
import { dispatchBinding } from "@/binding/dispatch";

const MOD_KEYCODES = new Set([
  "LCTRL", "LSHIFT", "LALT", "LGUI",
  "RCTRL", "RSHIFT", "RALT", "RGUI",
  "LCTL", "LSFT", "LCMD", "RCTL", "RSFT", "RCMD",
]);

function isModifierKeycode(code: string): boolean {
  return MOD_KEYCODES.has(code);
}

type Globals = {
  undecided: ActiveHoldTap | null;
  active: ActiveHoldTap[];
  /** Most recent HT seen (any status). Replaced when a new HT is created;
   *  status field tracks live mutations of the underlying ActiveHoldTap. */
  lastHt: ActiveHoldTap | null;
  queue: CaptureQueue;
  lastTapped: { position: number; timestamp: number };
  layers: number[];
  pressed: Set<Position>;
  output: HidEvent[];
  trace: TraceEntry[];
  warnings: string[];
};

function newGlobals(initialLayer = 0): Globals {
  return {
    undecided: null,
    active: [],
    lastHt: null,
    queue: new CaptureQueue(),
    lastTapped: { position: Number.MIN_SAFE_INTEGER, timestamp: Number.MIN_SAFE_INTEGER },
    layers: [initialLayer],
    pressed: new Set<Position>(),
    output: [],
    trace: [],
    warnings: [],
  };
}

function findBindingForPosition(cfg: ConfigSnapshot, layers: number[], pos: number): Binding {
  // Top of stack first; "trans" falls through to the next layer down.
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = cfg.layers.find((l) => l.id === layers[i]);
    if (!layer) continue;
    const b = layer.bindings[pos];
    if (!b || b.kind === "trans") continue;
    return b;
  }
  return { kind: "none" };
}

function findHoldTapDef(cfg: ConfigSnapshot, defId: string): HoldTapDefinition | undefined {
  return cfg.holdTapDefs.find((d) => d.id === defId);
}

function requireHoldTapDef(
  g: Globals,
  cfg: ConfigSnapshot,
  defId: string,
  t: number
): HoldTapDefinition | null {
  const def = cfg.holdTapDefs.find((d) => d.id === defId);
  if (!def) {
    const msg = `hold-tap definition "${defId}" not found`;
    if (!g.warnings.includes(msg)) g.warnings.push(msg);
    g.trace.push({ type: "warning", t, message: msg });
    return null;
  }
  return def;
}

function emitPress(g: Globals, ev: HidEvent, t: number) {
  g.output.push(ev);
  g.trace.push({ type: "output", t, hid: ev });
}

function pressHoldBinding(g: Globals, ht: ActiveHoldTap, t: number, def: HoldTapDefinition) {
  if (def.kind === "layer-tap") {
    const layerId = Number(ht.paramHold);
    g.layers.push(layerId);
  } else {
    // mod-tap: holdParam is a keycode like "LSHIFT".
    emitPress(g, { kind: "press", code: ht.paramHold }, t);
  }
}

function pressTapBinding(g: Globals, ht: ActiveHoldTap, t: number) {
  emitPress(g, { kind: "press", code: ht.paramTap }, t);
  g.lastTapped = { position: ht.position, timestamp: ht.timestamp };
}

function releaseHoldBinding(g: Globals, ht: ActiveHoldTap, t: number, def: HoldTapDefinition) {
  if (def.kind === "layer-tap") {
    const layerId = Number(ht.paramHold);
    const idx = g.layers.lastIndexOf(layerId);
    if (idx >= 0) g.layers.splice(idx, 1);
  } else {
    emitPress(g, { kind: "release", code: ht.paramHold }, t);
  }
}

function releaseTapBinding(g: Globals, ht: ActiveHoldTap, t: number) {
  emitPress(g, { kind: "release", code: ht.paramTap }, t);
}

function decideHoldTap(
  g: Globals,
  ht: ActiveHoldTap,
  moment: DecisionMoment,
  t: number,
  def: HoldTapDefinition,
  cfg: ConfigSnapshot
) {
  if (ht.status !== "undecided") return;
  let next: Status = decideByFlavor(def.flavor, moment, "undecided");
  if (next === "undecided") return;
  next = decidePositional(next, ht.positionOfFirstOtherKey, def.holdTriggerKeyPositions);
  ht.status = next;
  ht.decidedAt = t;
  g.trace.push({
    type: "decide",
    t,
    position: ht.position,
    flavor: def.flavor,
    moment,
    result: next,
  });
  g.undecided = null;
  if (next === "tap") {
    if (ht.immediateHoldPressed && !def.holdWhileUndecidedLinger) {
      releaseHoldBinding(g, ht, t, def); // release hold before tap
    }
    pressTapBinding(g, ht, t);
  } else if (next === "hold-timer" && def.retroTap) {
    // Defer: do not press the hold yet. Will be pressed if another key arrives,
    // or converted to tap on HT release.
  } else {
    if (!ht.immediateHoldPressed) pressHoldBinding(g, ht, t, def);
    // else already pressed — no-op
  }
  // Drain captured events back into the runtime as if they just happened.
  g.queue.drain((cap) => {
    if (cap.tag === "pos") handleInput(g, cfg, cap.ev);
    // "code" captured events are HID modifier replay — Task 16 (hold-while-undecided).
  });
}

function decideRetroTap(g: Globals, ht: ActiveHoldTap, def: HoldTapDefinition, t: number) {
  if (!def.retroTap) return;
  if (ht.status !== "hold-timer") return;
  // No hold press was emitted (we deferred). Convert to tap.
  ht.status = "tap";
  ht.decidedAt = t;
  g.trace.push({
    type: "decide",
    t,
    position: ht.position,
    flavor: def.flavor,
    moment: "KEY_UP",
    result: "tap",
  });
  pressTapBinding(g, ht, t);
}

function handleInput(g: Globals, cfg: ConfigSnapshot, ev: SimEvent) {
  if (ev.kind === "key_down") g.pressed.add(ev.position);
  else g.pressed.delete(ev.position);

  // retro-tap: when an OTHER-key event arrives and any HOLD_TIMER retro-tap HT
  // exists in g.active (deferred press), press its hold binding now and mark
  // it as hold-interrupt. Mirrors `update_hold_status_for_retro_tap` in ZMK.
  // Skip events for the HT's own position — that's a self-release and is the
  // signal to convert deferred hold → tap (handled by decideRetroTap).
  if (ev.kind === "key_down" || ev.kind === "key_up") {
    for (const ht of g.active) {
      if (ht.position === ev.position) continue;
      if (g.undecided && ht === g.undecided) continue;
      const def = findHoldTapDef(cfg, ht.defId);
      if (!def?.retroTap) continue;
      if (ht.status === "hold-timer") {
        ht.status = "hold-interrupt";
        ht.decidedAt = ev.t;
        pressHoldBinding(g, ht, ev.t, def);
      }
    }
  }
  if (ev.kind === "key_down") {
    if (g.undecided) {
      // Track first other key for positional logic.
      if (g.undecided.positionOfFirstOtherKey === null) {
        g.undecided.positionOfFirstOtherKey = ev.position;
      }
      const ok = g.queue.push({ tag: "pos", ev });
      if (!ok) {
        const msg = "capture queue full, event dropped";
        g.trace.push({ type: "warning", t: ev.t, message: msg });
        if (!g.warnings.includes(msg)) g.warnings.push(msg);
      }
      g.trace.push({ type: "capture", t: ev.t, position: ev.position, eventKind: "down" });
      // Some flavors decide on OTHER_KEY_DOWN.
      const def = requireHoldTapDef(g, cfg, g.undecided.defId, ev.t);
      if (!def) {
        g.undecided = null;
        return;
      }
      decideHoldTap(g, g.undecided, "OTHER_KEY_DOWN", ev.t, def, cfg);
      return;
    }
    const binding = findBindingForPosition(cfg, g.layers, ev.position);
    if (binding.kind === "ht") {
      const def = requireHoldTapDef(g, cfg, binding.defId, ev.t);
      if (!def) return;
      const ht: ActiveHoldTap = {
        position: ev.position,
        paramHold: binding.holdParam,
        paramTap: binding.tapParam,
        timestamp: ev.t,
        status: "undecided",
        defId: def.id,
        positionOfFirstOtherKey: null,
        immediateHoldPressed: false,
      };
      g.undecided = ht;
      g.active.push(ht);
      g.lastHt = ht;
      g.trace.push({ type: "ht-press", t: ev.t, position: ev.position, defId: def.id });

      if (def.holdWhileUndecided) {
        pressHoldBinding(g, ht, ev.t, def);
        ht.immediateHoldPressed = true;
      }

      if (isQuickTap(ev.t, ev.position, def, g.lastTapped)) {
        decideHoldTap(g, ht, "QUICK_TAP", ev.t, def, cfg);
      }
    } else {
      // Plain key-press: emit immediately.
      const r = dispatchBinding(binding, "press", { layers: g.layers });
      r.hid.forEach((h) => emitPress(g, h, ev.t));
      if (binding.kind === "kp") {
        // Only non-modifier keypresses count for prior-idle.
        if (!isModifierKeycode(binding.keycode)) {
          g.lastTapped = { position: Number.MIN_SAFE_INTEGER, timestamp: ev.t };
        }
      }
    }
  } else {
    // key_up

    // Branch 1: release of the still-undecided HT itself.
    if (g.undecided && g.undecided.position === ev.position) {
      const ht = g.undecided;
      const def = requireHoldTapDef(g, cfg, ht.defId, ev.t);
      if (!def) {
        g.undecided = null;
        g.active = g.active.filter((a) => a !== ht);
        return;
      }
      decideHoldTap(g, ht, "KEY_UP", ev.t, def, cfg);
      if (ht.status === "tap") {
        releaseTapBinding(g, ht, ev.t);
        if (ht.immediateHoldPressed && def.holdWhileUndecidedLinger) {
          releaseHoldBinding(g, ht, ev.t, def); // linger release at the end
        }
      } else {
        releaseHoldBinding(g, ht, ev.t, def);
      }
      g.active = g.active.filter((a) => a !== ht);
      return;
    }

    // Branch 2: release of an already-decided active HT at this position.
    // Take this BEFORE the undecided/capture branch, because an undecided HT
    // at a different position should not swallow the release of a decided HT.
    {
      const decidedHt = g.active.find(
        (a) => a.position === ev.position && a.status !== "undecided",
      );
      if (decidedHt) {
        const def = requireHoldTapDef(g, cfg, decidedHt.defId, ev.t);
        if (!def) {
          g.active = g.active.filter((a) => a !== decidedHt);
          return;
        }
        decideRetroTap(g, decidedHt, def, ev.t);
        if (decidedHt.status === "tap") releaseTapBinding(g, decidedHt, ev.t);
        else releaseHoldBinding(g, decidedHt, ev.t, def);
        g.active = g.active.filter((a) => a !== decidedHt);
        return;
      }
    }

    // Branch 3: undecided HT at another position; this release is for an
    // other-key (the position is NOT in active as decided).
    // Mirrors ZMK behavior_hold_tap.c position_state_changed_listener:
    // a release whose corresponding down was NOT captured (i.e. the key
    // was pressed BEFORE the HT became active) bubbles through and does
    // NOT trigger an OTHER_KEY_UP decision. Otherwise we capture the up
    // and run the OTHER_KEY_UP decision moment.
    if (g.undecided && g.undecided.position !== ev.position) {
      const queue = g.queue.snapshot();
      const downWasCaptured = queue.some(
        (q) => q.tag === "pos" && q.ev.kind === "key_down" && q.ev.position === ev.position
      );
      if (!downWasCaptured) {
        // Bubble: emit the release for the underlying binding (if any) and
        // leave the undecided HT alone.
        const binding = findBindingForPosition(cfg, g.layers, ev.position);
        if (binding.kind !== "ht") {
          const r = dispatchBinding(binding, "release", { layers: g.layers });
          r.hid.forEach((h) => emitPress(g, h, ev.t));
        }
        return;
      }
      const ok = g.queue.push({ tag: "pos", ev });
      if (!ok) {
        const msg = "capture queue full, event dropped";
        g.trace.push({ type: "warning", t: ev.t, message: msg });
        if (!g.warnings.includes(msg)) g.warnings.push(msg);
      }
      g.trace.push({ type: "capture", t: ev.t, position: ev.position, eventKind: "up" });
      const def = requireHoldTapDef(g, cfg, g.undecided.defId, ev.t);
      if (!def) {
        g.undecided = null;
        return;
      }
      decideHoldTap(g, g.undecided, "OTHER_KEY_UP", ev.t, def, cfg);
      if (g.undecided) return; // still undecided, keep capturing
      // Decision was made; queue was drained inside decideHoldTap.
      return;
    }

    // Branch 4: plain non-HT key release (position not in active at all).
    const binding = findBindingForPosition(cfg, g.layers, ev.position);
    if (binding.kind !== "ht") {
      const r = dispatchBinding(binding, "release", { layers: g.layers });
      r.hid.forEach((h) => emitPress(g, h, ev.t));
    }
  }
}

function maybeFireTimer(g: Globals, cfg: ConfigSnapshot, t: number) {
  if (!g.undecided) return;
  const def = requireHoldTapDef(g, cfg, g.undecided.defId, t);
  if (!def) {
    g.undecided = null;
    return;
  }
  if (t >= g.undecided.timestamp + def.tappingTermMs) {
    decideHoldTap(g, g.undecided, "TIMER", g.undecided.timestamp + def.tappingTermMs, def, cfg);
  }
}

export function run(input: RunInput): RunOutput {
  const g = newGlobals(input.initialLayer);
  for (const ev of input.events) {
    maybeFireTimer(g, input.config, ev.t);
    handleInput(g, input.config, ev);
  }
  // Final timer flush — for HTs still undecided after all input.
  if (g.undecided) {
    const def = requireHoldTapDef(g, input.config, g.undecided.defId, g.undecided.timestamp);
    if (def) {
      maybeFireTimer(g, input.config, g.undecided.timestamp + def.tappingTermMs);
    } else {
      g.undecided = null;
    }
  }
  return { output: g.output, trace: g.trace, warnings: g.warnings };
}

export type Runtime = {
  feed(ev: SimEvent): void;
  tickTo(t: Timestamp): void;
  observe(): { output: HidEvent[]; trace: TraceEntry[]; warnings: string[] };
  live(): import("./types").LiveSimState;
  reset(): void;
};

export function createRuntime(config: ConfigSnapshot, initialLayer = 0): Runtime {
  let g = newGlobals(initialLayer);
  return {
    feed(ev: SimEvent) {
      maybeFireTimer(g, config, ev.t);
      handleInput(g, config, ev);
    },
    tickTo(t: Timestamp) {
      maybeFireTimer(g, config, t);
    },
    observe() {
      return { output: g.output.slice(), trace: g.trace.slice(), warnings: g.warnings.slice() };
    },
    live() {
      return {
        undecidedHT: g.undecided ? { ...g.undecided } : null,
        lastHoldTap: g.lastHt ? { ...g.lastHt } : null,
        capturedEventCount: g.queue.size(),
        capturedEventsPreview: g.queue.snapshot(),
        pressedPositions: new Set(g.pressed),
        heldHoldTaps: g.active
          .filter((a) => a.status === "hold-interrupt" || a.status === "hold-timer")
          .map((a) => a.position),
        activeLayerStack: [...g.layers],
      };
    },
    reset() {
      g = newGlobals(initialLayer);
    },
  };
}
