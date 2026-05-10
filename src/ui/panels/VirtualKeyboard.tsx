import { PRESETS } from "@/layouts/presets";
import { useConfigStore } from "@/state/configStore";
import { useUiStore } from "@/state/uiStore";
import { useSimStore } from "@/state/simStore";
import { BindingPopover } from "./BindingPopover";
import type { Binding } from "@/core/types";

function bindingLegend(b: Binding | undefined): string | null {
  if (!b || b.kind === "trans" || b.kind === "none") return null;
  if (b.kind === "kp") return null; // primary legend already shown
  if (b.kind === "mo") return `MO ${b.layer}`;
  return `${b.holdParam}/${b.tapParam}`;
}

/** What the user sees as the primary legend on a key for the *current layer*.
 *  On Base it's the QWERTY/printed legend; on overlay layers it's the bound
 *  keycode (e.g. N4 on Sym layer for the F position) so the keymap actually
 *  reflects what pressing the key would emit. */
function primaryLegend(b: Binding | undefined, fallback: string): string {
  if (!b) return fallback;
  if (b.kind === "kp") return b.keycode;
  if (b.kind === "mo") return `MO${b.layer}`;
  if (b.kind === "ht") return b.tapParam;
  return fallback;
}

function bindingTextClass(b: Binding | undefined): string {
  if (!b) return "text-zinc-700";
  if (b.kind === "ht") return "text-blue-300";
  if (b.kind === "mo") return "text-violet-300";
  if (b.kind === "kp") return "text-zinc-300";
  if (b.kind === "trans") return "text-zinc-700";
  return "text-zinc-700";
}

function liveBgClass(pressed: boolean, held: boolean): string {
  if (held) return "bg-violet-500/20 ring-1 ring-violet-400/50";
  if (pressed) return "bg-zinc-100/15";
  return "bg-white/[0.025] hover:bg-white/[0.06]";
}

function liveTextOverride(pressed: boolean, held: boolean): string {
  if (held) return "!text-violet-200";
  if (pressed) return "!text-zinc-50";
  return "";
}

/** Resolve the binding for a position by walking the active layer stack from
 *  the top down. "trans" / missing entries fall through to the layer below,
 *  matching the runtime's findBindingForPosition semantics so the keymap UI
 *  shows what pressing the key would actually emit. */
function resolveBindingFor(
  pos: number,
  stack: number[],
  layers: { id: number; bindings: Record<number, Binding> }[],
): Binding | undefined {
  for (let i = stack.length - 1; i >= 0; i--) {
    const layer = layers.find((l) => l.id === stack[i]);
    if (!layer) continue;
    const b = layer.bindings[pos];
    if (!b || b.kind === "trans") continue;
    return b;
  }
  return undefined;
}

export function VirtualKeyboard() {
  const layers = useConfigStore((s) => s.layers);
  const layoutId = useConfigStore((s) => s.layoutId);
  const editorLayerId = useUiStore((s) => s.activeLayerId);
  const live = useSimStore((s) => s.live);
  const pressed = live.pressedPositions;
  const held = new Set(live.heldHoldTaps);

  // The keymap UI follows the *live* top-of-stack layer when the runtime has
  // pushed something (e.g., layer-tap engaged). When nothing is pushed, fall
  // back to whichever layer the editor sidebar is focused on.
  const liveStack = live.activeLayerStack;
  const livePushedSomething = liveStack.length > 1;
  const effectiveLayerId = livePushedSomething
    ? liveStack[liveStack.length - 1]!
    : editorLayerId;
  const effectiveStack = livePushedSomething ? liveStack : [editorLayerId];

  const layout = PRESETS.find((p) => p.layout.id === layoutId)?.layout ?? PRESETS[0]!.layout;
  const positions = layout.positions;
  const KEY_BASE_PX = 40;
  const KEY_GAP_PX = 4;
  const UNIT = KEY_BASE_PX + KEY_GAP_PX;

  // Compute the actual screen-space bounding box. For splayed boards (Totem)
  // each rotated key extends beyond its un-rotated x..x+w / y..y+h slot, so
  // we walk the four corners under rotation around the key's center and
  // track the min/max. Non-rotated boards collapse to plain x/y bounds.
  const corners: Array<{ x: number; y: number }> = [];
  for (const p of positions) {
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const r = ((p.rotation ?? 0) * Math.PI) / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const halfW = p.width / 2;
    const halfH = p.height / 2;
    for (const [dx, dy] of [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ] as const) {
      corners.push({ x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos });
    }
  }
  const minX = Math.min(...corners.map((c) => c.x));
  const minY = Math.min(...corners.map((c) => c.y));
  const maxX = Math.max(...corners.map((c) => c.x));
  const maxY = Math.max(...corners.map((c) => c.y));

  return (
    <div
      className="relative inline-block"
      style={{
        width: `${(maxX - minX) * UNIT - KEY_GAP_PX}px`,
        height: `${(maxY - minY) * UNIT - KEY_GAP_PX}px`,
      }}
    >
      {positions.map((k) => {
        const b = resolveBindingFor(k.index, effectiveStack, layers);
        const isPressed = pressed.has(k.index);
        const isHeld = held.has(k.index);
        return (
          <BindingPopover
            key={k.index}
            position={k.index}
            layerId={effectiveLayerId}
            current={b}
            trigger={
              <button
                title={`pos ${k.index} · ${k.eventCode}`}
                className={`absolute flex flex-col items-center justify-center overflow-hidden rounded select-none cursor-pointer transition-all duration-100 ${liveBgClass(isPressed, isHeld)} ${bindingTextClass(b)} ${liveTextOverride(isPressed, isHeld)}`}
                style={{
                  left: `${(k.x - minX) * UNIT}px`,
                  top: `${(k.y - minY) * UNIT}px`,
                  width: `${k.width * UNIT - KEY_GAP_PX}px`,
                  height: `${k.height * UNIT - KEY_GAP_PX}px`,
                  transform: k.rotation ? `rotate(${k.rotation}deg)` : undefined,
                  transformOrigin: "center center",
                }}
              >
                {/* `key` ties the inner content lifetime to the active layer
                    — when the user pushes/pops a layer, React remounts this
                    fragment and the slide-in keyframe replays. */}
                <div
                  key={effectiveLayerId}
                  className="flex flex-col items-center justify-center animate-layer-slide-in"
                >
                  <span className="text-[12px] font-mono leading-none tracking-tight">
                    {primaryLegend(b, k.legendQwerty)}
                  </span>
                  {bindingLegend(b) ? (
                    <span className="text-[8px] font-mono leading-none mt-0.5 opacity-70">
                      {bindingLegend(b)}
                    </span>
                  ) : null}
                </div>
              </button>
            }
          />
        );
      })}
    </div>
  );
}
