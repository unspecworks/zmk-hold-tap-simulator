import { useEffect, useMemo, useRef } from "react";
import { useSimStore } from "@/state/simStore";
import { useConfigStore } from "@/state/configStore";
import { useUiStore } from "@/state/uiStore";
import { PRESETS, buildEventCodeMap } from "@/layouts/presets";
import { useKeyboardCapture } from "./useKeyboardCapture";

/**
 * Mounts at App level exactly once. Always-on capture; engine rebuilds when
 * the user edits HT options so the next keystroke uses the new settings.
 */
export function useSimulationEffects() {
  const feed = useSimStore((s) => s.feed);
  const tick = useSimStore((s) => s.tick);
  const reset = useSimStore((s) => s.reset);
  const applyConfig = useSimStore((s) => s.applyConfig);

  // Subscribe to the parts of config that affect the runtime.
  const holdTapDefs = useConfigStore((s) => s.holdTapDefs);
  const layers = useConfigStore((s) => s.layers);
  const layoutId = useConfigStore((s) => s.layoutId);
  const currentView = useUiStore((s) => s.currentView);

  // Resolve active layout from layoutId via the presets registry. Falls back
  // to the first preset's layout when an unknown id is persisted.
  const positionByCode = useMemo(() => {
    const found = PRESETS.find((p) => p.layout.id === layoutId);
    const layout = found ? found.layout : PRESETS[0]!.layout;
    return buildEventCodeMap(layout);
  }, [layoutId]);

  // When the active layout has Escape mapped (e.g., Corne thumb), let
  // useKeyboardCapture handle it instead of using it as a global "reset run"
  // shortcut.
  const escIsLayoutKey = "Escape" in positionByCode;

  useKeyboardCapture({
    positionByCode,
    onEvent: (ev) => {
      // Capture is only active on the simulator view; key events on the help
      // page must not feed the runtime.
      if (currentView !== "simulator") return;
      feed(ev);
    },
  });

  // When the user navigates away from the simulator, clear the runtime so
  // any in-flight hold-tap state doesn't outlive the visit. Otherwise a key
  // held when the user clicks "도움말" would leave a hold dangling forever.
  useEffect(() => {
    if (currentView !== "simulator") {
      reset();
    }
  }, [currentView, reset]);

  // rAF tick to fire timers between input events.
  useEffect(() => {
    let raf = 0;
    function loop() {
      tick();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tick]);

  // Rebuild the runtime when the config changes (skip the very first render —
  // simStore already built a runtime eagerly at module load with the same config).
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    applyConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdTapDefs, layers, layoutId]);

  // Esc key resets the run. Skipped while a form element is focused so the
  // user can still cancel an inline edit without wiping their progress.
  // Also skipped when the active layout has Escape mapped (e.g., Corne thumb)
  // — useKeyboardCapture preventDefault's it and feeds it to the engine.
  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (escIsLayoutKey) return;
      const t = e.target;
      if (t instanceof HTMLElement) {
        const tag = t.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (t.isContentEditable) return;
      }
      reset();
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [reset, escIsLayoutKey]);
}
