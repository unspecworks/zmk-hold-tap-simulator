import { useEffect, useRef } from "react";
import type { SimEvent } from "@/core/types";
import { getRuntimeStartTime } from "@/state/simStore";
import { heldDown } from "./keyboardCaptureState";

/**
 * Always-on physical-keyboard capture. Form-element targets (input, textarea,
 * select, contenteditable) are ignored so the user can still edit settings
 * without their typing being fed to the simulator.
 *
 * The `positionByCode` map is derived from the active layout — when the user
 * switches presets, the map is rebuilt and (via ref) the listener picks up
 * the new mapping without re-binding the global event listeners.
 *
 * Read the runtime-start baseline live (via `getRuntimeStartTime()`) inside
 * `relativeT`, never via a snapshotted prop. The runtime is rebuilt whenever
 * scenarios switch / config changes, and this hook may not re-render in sync
 * with that — a stale snapshot here drifts event timestamps from the engine's
 * baseline and breaks elapsed/progress in the live readout.
 */
export function useKeyboardCapture(opts: {
  /** event.code → position lookup, derived from the active layout. */
  positionByCode: Record<string, number>;
  onEvent(ev: SimEvent): void;
  onUnknownCode?(code: string): void;
}) {
  const onEventRef = useRef(opts.onEvent);
  onEventRef.current = opts.onEvent;
  const onUnknownRef = useRef(opts.onUnknownCode);
  onUnknownRef.current = opts.onUnknownCode;
  const mapRef = useRef(opts.positionByCode);
  mapRef.current = opts.positionByCode;

  useEffect(() => {
    function relativeT() {
      return Math.round(performance.now() - getRuntimeStartTime());
    }

    function isFormElement(el: EventTarget | null): boolean {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      return el.isContentEditable;
    }

    function onDown(e: KeyboardEvent) {
      if (isFormElement(e.target)) return;
      const pos = mapRef.current[e.code];
      if (pos === undefined) {
        onUnknownRef.current?.(e.code);
        return;
      }
      e.preventDefault();
      if (heldDown.has(e.code)) return;
      heldDown.add(e.code);
      onEventRef.current({ kind: "key_down", position: pos, t: relativeT() });
    }

    function onUp(e: KeyboardEvent) {
      if (isFormElement(e.target)) return;
      const pos = mapRef.current[e.code];
      if (pos === undefined) return;
      e.preventDefault();
      if (!heldDown.has(e.code)) return;
      heldDown.delete(e.code);
      onEventRef.current({ kind: "key_up", position: pos, t: relativeT() });
    }

    /**
     * Window blur recovery: the OS may not deliver `keyup` events when the
     * user tabs away while a key is held, so we synthesise releases for every
     * key the engine still thinks is down.
     */
    function onBlur() {
      const t = relativeT();
      for (const code of heldDown) {
        const pos = mapRef.current[code];
        if (pos !== undefined) {
          onEventRef.current({ kind: "key_up", position: pos, t });
        }
      }
      heldDown.clear();
    }

    window.addEventListener("keydown", onDown, { capture: true });
    window.addEventListener("keyup", onUp, { capture: true });
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown, { capture: true });
      window.removeEventListener("keyup", onUp, { capture: true });
      window.removeEventListener("blur", onBlur);
    };
  }, []);
}
