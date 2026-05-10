import { describe, expect, it } from "vitest";
import { createRuntime, run } from "@/core/runtime";
import type { ConfigSnapshot, HoldTapDefinition, Layer, SimEvent } from "@/core/types";

function balancedDef(overrides: Partial<HoldTapDefinition> = {}): HoldTapDefinition {
  return {
    id: "ht",
    displayName: "ht",
    kind: "mod-tap",
    flavor: "balanced",
    tappingTermMs: 200,
    quickTapMs: -1,
    requirePriorIdleMs: -1,
    holdWhileUndecided: false,
    holdWhileUndecidedLinger: false,
    retroTap: false,
    holdTriggerKeyPositions: [],
    holdTriggerOnRelease: false,
    ...overrides,
  };
}

function configWithHtAt(position: number, def: HoldTapDefinition): ConfigSnapshot {
  const baseLayer: Layer = {
    id: 0,
    name: "Base",
    bindings: {
      [position]: {
        kind: "ht",
        defId: def.id,
        holdParam: "LSHIFT",
        tapParam: "F",
      },
    },
  };
  return { holdTapDefs: [def], layers: [baseLayer], layoutId: "qwerty-60" };
}

describe("runtime.run — minimal", () => {
  it("HT down→up before timer with no other keys → tap", () => {
    const def = balancedDef({ id: "ht_min" });
    const cfg = configWithHtAt(0, def);
    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 10 },
        { kind: "key_up", position: 0, t: 30 },
      ],
    });
    expect(result.output).toEqual([
      { kind: "press", code: "F" },
      { kind: "release", code: "F" },
    ]);
  });

  it("HT down with no release → undecided until timer fires → hold-timer", () => {
    const def = balancedDef({ id: "ht_timer", tappingTermMs: 100 });
    const cfg = configWithHtAt(0, def);
    const result = run({
      config: cfg,
      events: [{ kind: "key_down", position: 0, t: 0 }],
    });
    // We expect: hold press at t=100 (timer fires). No release because we never released.
    expect(result.output).toEqual([{ kind: "press", code: "LSHIFT" }]);
  });
});

describe("runtime.run — capture and replay", () => {
  it("balanced: HT held while other key tapped within term → hold-interrupt", () => {
    const def = balancedDef({ id: "ht_cap", tappingTermMs: 200 });
    const cfg = configWithHtAt(0, def);
    // Add a plain key at position 1.
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "J" };

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 10 },     // HT down
        { kind: "key_down", position: 1, t: 50 },     // other down (captured)
        { kind: "key_up",   position: 1, t: 90 },     // other up → balanced decides hold-interrupt
        { kind: "key_up",   position: 0, t: 120 },    // HT up
      ],
    });

    // Expected output order: SHIFT press, J press (replayed), J release (replayed), SHIFT release.
    expect(result.output).toEqual([
      { kind: "press", code: "LSHIFT" },
      { kind: "press", code: "J" },
      { kind: "release", code: "J" },
      { kind: "release", code: "LSHIFT" },
    ]);
  });

  it("hold-preferred: HT decides on other key DOWN (not waiting for up)", () => {
    const def = balancedDef({ id: "ht_hp", flavor: "hold-preferred", tappingTermMs: 200 });
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "J" };

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 10 },
        { kind: "key_down", position: 1, t: 50 },     // hold-preferred decides here
        { kind: "key_up",   position: 1, t: 90 },
        { kind: "key_up",   position: 0, t: 120 },
      ],
    });

    expect(result.output).toEqual([
      { kind: "press", code: "LSHIFT" },
      { kind: "press", code: "J" },
      { kind: "release", code: "J" },
      { kind: "release", code: "LSHIFT" },
    ]);
  });
});

describe("runtime.run — quick-tap & prior-idle", () => {
  it("quick-tap: same HT pressed within window → forced tap", () => {
    const def = balancedDef({ id: "ht_qt", tappingTermMs: 200, quickTapMs: 200 });
    const cfg = configWithHtAt(0, def);

    const result = run({
      config: cfg,
      events: [
        // First press → tap (released before term)
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_up",   position: 0, t: 50 },
        // Second press within quickTapMs → forced tap, even if held longer
        { kind: "key_down", position: 0, t: 100 },
        { kind: "key_up",   position: 0, t: 500 },
      ],
    });

    // Both should be tap → F press/release twice.
    expect(result.output).toEqual([
      { kind: "press", code: "F" },
      { kind: "release", code: "F" },
      { kind: "press", code: "F" },
      { kind: "release", code: "F" },
    ]);
  });

  it("require-prior-idle: HT pressed shortly after another key tap → forced tap", () => {
    const def = balancedDef({ id: "ht_rpi", tappingTermMs: 300, requirePriorIdleMs: 150 });
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "K" };

    const result = run({
      config: cfg,
      events: [
        // Quick K tap then HT
        { kind: "key_down", position: 1, t: 0 },
        { kind: "key_up",   position: 1, t: 30 },
        // HT pressed t=80, lastTapped(K).t=0; window = 0+150=150 > 80 → quick-tap
        { kind: "key_down", position: 0, t: 80 },
        { kind: "key_up",   position: 0, t: 500 }, // long hold, but already decided as tap
      ],
    });

    expect(result.output).toEqual([
      { kind: "press",   code: "K" },
      { kind: "release", code: "K" },
      { kind: "press",   code: "F" },
      { kind: "release", code: "F" },
    ]);
  });
});

describe("runtime.run — retro-tap", () => {
  it("retro-tap: held past term with no other key → tap", () => {
    const def = balancedDef({
      id: "ht_retro",
      tappingTermMs: 100,
      retroTap: true,
    });
    const cfg = configWithHtAt(0, def);

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_up",   position: 0, t: 250 }, // held past term, no other keys
      ],
    });

    // Without retro-tap this would be hold-timer (LSHIFT press). With retro-tap → tap (F).
    expect(result.output).toEqual([
      { kind: "press",   code: "F" },
      { kind: "release", code: "F" },
    ]);
  });

  it("retro-tap: held past term WITH another key intervening → still hold (HOLD_INTERRUPT)", () => {
    const def = balancedDef({
      id: "ht_retro2",
      tappingTermMs: 100,
      retroTap: true,
    });
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "J" };

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_down", position: 1, t: 50 },
        { kind: "key_up",   position: 1, t: 80 },
        { kind: "key_up",   position: 0, t: 250 },
      ],
    });

    // HOLD_INTERRUPT (balanced fires on OTHER_KEY_UP); retro-tap does NOT apply.
    expect(result.output).toEqual([
      { kind: "press",   code: "LSHIFT" },
      { kind: "press",   code: "J" },
      { kind: "release", code: "J" },
      { kind: "release", code: "LSHIFT" },
    ]);
  });
});

describe("runtime.run — hold-while-undecided", () => {
  it("presses hold immediately on KEY_DOWN; releases before tap if decision is tap", () => {
    const def = balancedDef({
      id: "ht_hwu",
      holdWhileUndecided: true,
      tappingTermMs: 200,
    });
    const cfg = configWithHtAt(0, def);

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_up",   position: 0, t: 50 }, // tap (KEY_UP before term)
      ],
    });

    expect(result.output).toEqual([
      { kind: "press",   code: "LSHIFT" }, // immediate
      { kind: "release", code: "LSHIFT" }, // before tap press
      { kind: "press",   code: "F" },
      { kind: "release", code: "F" },
    ]);
  });

  it("linger: keeps hold pressed until tap binding is released", () => {
    const def = balancedDef({
      id: "ht_linger",
      holdWhileUndecided: true,
      holdWhileUndecidedLinger: true,
      tappingTermMs: 200,
    });
    const cfg = configWithHtAt(0, def);

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_up",   position: 0, t: 50 },
      ],
    });

    expect(result.output).toEqual([
      { kind: "press",   code: "LSHIFT" }, // immediate
      { kind: "press",   code: "F" },      // tap press WITHOUT releasing hold first
      { kind: "release", code: "F" },      // tap release
      { kind: "release", code: "LSHIFT" }, // hold released after tap
    ]);
  });
});

describe("runtime.run — layer-tap", () => {
  it("layer-tap held past term activates layer; releasing deactivates it", () => {
    const def = balancedDef({
      id: "lt_nav",
      kind: "layer-tap",
      tappingTermMs: 100,
    });
    const cfg: ConfigSnapshot = {
      holdTapDefs: [def],
      layers: [
        {
          id: 0,
          name: "Base",
          bindings: {
            0: { kind: "ht", defId: "lt_nav", holdParam: "1", tapParam: "SPACE" },
            1: { kind: "kp", keycode: "Q" },
          },
        },
        {
          id: 1,
          name: "Nav",
          bindings: { 1: { kind: "kp", keycode: "LEFT" } },
        },
      ],
      layoutId: "qwerty-60",
    };

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },     // LT down
        // Timer fires at t=100 → hold-timer → activate layer 1
        { kind: "key_down", position: 1, t: 150 },   // now resolves to Nav layer → LEFT
        { kind: "key_up",   position: 1, t: 180 },
        { kind: "key_up",   position: 0, t: 220 },   // LT up → deactivate layer
      ],
    });

    expect(result.output).toEqual([
      { kind: "press",   code: "LEFT" },
      { kind: "release", code: "LEFT" },
    ]);
  });
});

describe("runtime.run — capture overflow", () => {
  it("emits a warning when capture queue overflows", () => {
    // Use tap-preferred so the HT does not decide on OTHER_KEY_DOWN/UP — the queue keeps filling.
    const def = balancedDef({ id: "ht_ov", flavor: "tap-preferred", tappingTermMs: 10000 }); // never times out in this test
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "K" };

    const events: SimEvent[] = [{ kind: "key_down", position: 0, t: 0 }];
    // 50 paired events on position 1 → 100 captured events, exceeds 40
    for (let i = 0; i < 50; i++) {
      events.push({ kind: "key_down", position: 1, t: 1 + i * 2 });
      events.push({ kind: "key_up",   position: 1, t: 2 + i * 2 });
    }
    // Then release the HT to flush
    events.push({ kind: "key_up", position: 0, t: 1000 });

    const result = run({ config: cfg, events });
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toMatch(/capture queue full/i);
  });
});

describe("runtime.run — multi-HT serialization", () => {
  it("second HT pressed during undecided of first is captured and processed after", () => {
    const def = balancedDef({ id: "ht_a", tappingTermMs: 100 });
    const def2 = balancedDef({ id: "ht_b", tappingTermMs: 100, flavor: "tap-preferred" });
    const cfg: ConfigSnapshot = {
      holdTapDefs: [def, def2],
      layers: [
        {
          id: 0,
          name: "Base",
          bindings: {
            0: { kind: "ht", defId: "ht_a", holdParam: "LSHIFT", tapParam: "F" },
            1: { kind: "ht", defId: "ht_b", holdParam: "LCTRL",  tapParam: "J" },
          },
        },
      ],
      layoutId: "qwerty-60",
    };

    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_down", position: 1, t: 30 },
        { kind: "key_up",   position: 1, t: 60 },   // balanced: OTHER_KEY_UP → first HT decides hold-interrupt
        { kind: "key_up",   position: 0, t: 90 },
      ],
    });

    // First HT decides hold-interrupt: LSHIFT press.
    // Captured: pos1 down (HT_b), pos1 up.
    // After replay, pos1 down triggers ht_b creation. ht_b is tap-preferred,
    // so other-key events do not affect it. KEY_UP on pos1 (replayed) → tap → press/release J.
    // Then pos0 up → release LSHIFT.
    expect(result.output).toEqual([
      { kind: "press",   code: "LSHIFT" },
      { kind: "press",   code: "J" },
      { kind: "release", code: "J" },
      { kind: "release", code: "LSHIFT" },
    ]);
  });
});

describe("createRuntime — incremental", () => {
  it("matches run() output when fed equivalently", () => {
    const def = balancedDef({ id: "ht_inc", tappingTermMs: 100 });
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "J" };

    const events: import("@/core/types").SimEvent[] = [
      { kind: "key_down", position: 0, t: 10 },
      { kind: "key_down", position: 1, t: 30 },
      { kind: "key_up", position: 1, t: 60 },
      { kind: "key_up", position: 0, t: 90 },
    ];

    const batch = run({ config: cfg, events });

    const rt = createRuntime(cfg);
    for (const ev of events) {
      rt.tickTo(ev.t);
      rt.feed(ev);
    }
    rt.tickTo(1000);
    const inc = rt.observe();

    expect(inc.output).toEqual(batch.output);
  });

  it("reset() clears state", () => {
    const def = balancedDef({ id: "ht_rst" });
    const cfg = configWithHtAt(0, def);
    const rt = createRuntime(cfg);
    rt.feed({ kind: "key_down", position: 0, t: 0 });
    rt.feed({ kind: "key_up",   position: 0, t: 30 });
    expect(rt.observe().output.length).toBeGreaterThan(0);
    rt.reset();
    expect(rt.observe().output).toEqual([]);
    expect(rt.observe().trace).toEqual([]);
  });
});

describe("runtime.live() — view-model snapshot", () => {
  it("reports undecidedHT and capture queue size while undecided", () => {
    const def = balancedDef({ id: "ht_live", tappingTermMs: 200 });
    const cfg = configWithHtAt(0, def);
    cfg.layers[0].bindings[1] = { kind: "kp", keycode: "J" };

    const rt = createRuntime(cfg);
    rt.feed({ kind: "key_down", position: 0, t: 0 });

    const live1 = rt.live();
    expect(live1.undecidedHT?.position).toBe(0);
    expect(live1.undecidedHT?.status).toBe("undecided");
    expect(live1.capturedEventCount).toBe(0);
    expect(live1.pressedPositions.has(0)).toBe(true);

    rt.feed({ kind: "key_down", position: 1, t: 50 });
    const live2 = rt.live();
    // pos 1 was captured during undecided
    expect(live2.capturedEventCount).toBe(1);
    expect(live2.pressedPositions.has(1)).toBe(true);
  });

  it("clears undecidedHT after decision; pressedPositions reflects current down state", () => {
    const def = balancedDef({ id: "ht_live2", tappingTermMs: 100 });
    const cfg = configWithHtAt(0, def);
    const rt = createRuntime(cfg);

    rt.feed({ kind: "key_down", position: 0, t: 0 });
    rt.feed({ kind: "key_up",   position: 0, t: 30 });

    const live = rt.live();
    expect(live.undecidedHT).toBe(null);
    expect(live.pressedPositions.size).toBe(0);
  });
});

describe("runtime.run — defensive HT def lookup", () => {
  it("emits a warning and bails when binding references a missing HT def", () => {
    // configure a binding that points to a defId not present in holdTapDefs
    const cfg: import("@/core/types").ConfigSnapshot = {
      holdTapDefs: [],
      layers: [
        {
          id: 0,
          name: "Base",
          bindings: { 0: { kind: "ht", defId: "ghost", holdParam: "LSHIFT", tapParam: "F" } },
        },
      ],
      layoutId: "qwerty-60",
    };
    const result = run({
      config: cfg,
      events: [
        { kind: "key_down", position: 0, t: 0 },
        { kind: "key_up",   position: 0, t: 30 },
      ],
    });
    expect(result.warnings.some((w) => /not found/i.test(w))).toBe(true);
    // engine must not crash; output may be empty (the binding is effectively a no-op)
    expect(result.output).toEqual([]);
  });
});

describe("runtime.run — active HT release while another HT undecided", () => {
  it("releases the hold of a decided HT even when a different HT is mid-decision", () => {
    // Regression: pos0 decided as hold-timer (RSHIFT pressed), then pos1 HT
    // becomes undecided. The release of pos0 must still emit RSHIFT ↑ even
    // though g.undecided points to pos1 at that moment.
    const hmr: HoldTapDefinition = {
      id: "hmr",
      displayName: "h",
      kind: "mod-tap",
      flavor: "balanced",
      tappingTermMs: 200,
      quickTapMs: -1,
      requirePriorIdleMs: -1,
      holdWhileUndecided: false,
      holdWhileUndecidedLinger: false,
      retroTap: false,
      holdTriggerKeyPositions: [],
      holdTriggerOnRelease: false,
    };
    const cfg: ConfigSnapshot = {
      holdTapDefs: [hmr],
      layers: [
        {
          id: 0,
          name: "Base",
          bindings: {
            0: { kind: "ht", defId: "hmr", holdParam: "RSHIFT", tapParam: "J" },
            1: { kind: "ht", defId: "hmr", holdParam: "RCTRL",  tapParam: "K" },
          },
        },
      ],
      layoutId: "qwerty-60",
    };
    const events: SimEvent[] = [
      { kind: "key_down", position: 0, t: 0 },    // press HT-A (pos0)
      // Timer fires at t=200 → hold-timer → RSHIFT pressed (fired by maybeFireTimer at t=260)
      { kind: "key_down", position: 1, t: 260 },  // press HT-B (pos1) — now undecided
      { kind: "key_up",   position: 1, t: 280 },  // release HT-B → tap K
      { kind: "key_up",   position: 0, t: 400 },  // release HT-A → MUST release RSHIFT
    ];
    const out = run({ config: cfg, events });
    const codes = out.output.map((h) => `${h.kind === "press" ? "↓" : "↑"}${h.code}`);
    expect(codes).toContain("↓RSHIFT");
    expect(codes).toContain("↑RSHIFT");
    // RSHIFT presses and releases must be balanced.
    const presses  = out.output.filter((h) => h.code === "RSHIFT" && h.kind === "press").length;
    const releases = out.output.filter((h) => h.code === "RSHIFT" && h.kind === "release").length;
    expect(presses).toBe(releases);
  });
});
