import { describe, expect, it } from "vitest";
import { dispatchBinding } from "@/binding/dispatch";
import type { Binding } from "@/core/types";

describe("dispatchBinding", () => {
  it("kp press → HID press", () => {
    const b: Binding = { kind: "kp", keycode: "A" };
    expect(dispatchBinding(b, "press", { layers: [0] })).toEqual({
      hid: [{ kind: "press", code: "A" }],
      layerOps: [],
    });
  });

  it("kp release → HID release", () => {
    const b: Binding = { kind: "kp", keycode: "A" };
    expect(dispatchBinding(b, "release", { layers: [0] })).toEqual({
      hid: [{ kind: "release", code: "A" }],
      layerOps: [],
    });
  });

  it("mo press activates layer", () => {
    const b: Binding = { kind: "mo", layer: 1 };
    expect(dispatchBinding(b, "press", { layers: [0] })).toEqual({
      hid: [],
      layerOps: [{ kind: "activate", layer: 1 }],
    });
  });

  it("mo release deactivates layer", () => {
    const b: Binding = { kind: "mo", layer: 1 };
    expect(dispatchBinding(b, "release", { layers: [0, 1] })).toEqual({
      hid: [],
      layerOps: [{ kind: "deactivate", layer: 1 }],
    });
  });

  it("trans / none produce nothing", () => {
    const t: Binding = { kind: "trans" };
    const n: Binding = { kind: "none" };
    expect(dispatchBinding(t, "press", { layers: [0] }).hid).toEqual([]);
    expect(dispatchBinding(n, "press", { layers: [0] }).hid).toEqual([]);
  });
});
