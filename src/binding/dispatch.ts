import type { Binding, HidEvent } from "@/core/types";

export type LayerOp =
  | { kind: "activate"; layer: number }
  | { kind: "deactivate"; layer: number };

export type DispatchResult = {
  hid: HidEvent[];
  layerOps: LayerOp[];
};

export function dispatchBinding(
  binding: Binding,
  action: "press" | "release",
  _ctx: { layers: number[] }
): DispatchResult {
  switch (binding.kind) {
    case "kp":
      return {
        hid: [{ kind: action, code: binding.keycode }],
        layerOps: [],
      };
    case "mo":
      return {
        hid: [],
        layerOps: [
          {
            kind: action === "press" ? "activate" : "deactivate",
            layer: binding.layer,
          },
        ],
      };
    case "trans":
    case "none":
    case "ht":
      return { hid: [], layerOps: [] };
  }
}
