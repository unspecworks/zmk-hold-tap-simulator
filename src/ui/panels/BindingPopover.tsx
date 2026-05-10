import * as Popover from "@radix-ui/react-popover";
import { useState } from "react";
import type { Binding } from "@/core/types";
import { useConfigStore } from "@/state/configStore";
import { Button } from "@/ui/components/Button";

type Props = {
  position: number;
  layerId: number;
  current: Binding | undefined;
  trigger: React.ReactNode;
};

const COMMON_KEYCODES = ["A", "B", "C", "ENTER", "SPACE", "TAB", "BSPC", "ESC", "F"];
const COMMON_MODS = ["LSHIFT", "RSHIFT", "LCTRL", "RCTRL", "LALT", "RALT", "LGUI", "RGUI"];

const TAB_LABEL: Record<"kp" | "ht" | "mo" | "trans", string> = {
  kp: "keycode",
  ht: "hold-tap",
  mo: "layer",
  trans: "trans",
};

export function BindingPopover({ position, layerId, current, trigger }: Props) {
  const setBinding = useConfigStore((s) => s.setBinding);
  const clearBinding = useConfigStore((s) => s.clearBinding);
  const layers = useConfigStore((s) => s.layers);
  const defs = useConfigStore((s) => s.holdTapDefs);

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"kp" | "ht" | "mo" | "trans">(
    current?.kind === "ht"
      ? "ht"
      : current?.kind === "mo"
        ? "mo"
        : current?.kind === "trans"
          ? "trans"
          : "kp"
  );
  const [kpCode, setKpCode] = useState(current?.kind === "kp" ? current.keycode : "A");
  const [htDef, setHtDef] = useState(
    current?.kind === "ht" ? current.defId : defs[0]?.id ?? ""
  );
  const [htHold, setHtHold] = useState(current?.kind === "ht" ? current.holdParam : "LSHIFT");
  const [htTap, setHtTap] = useState(current?.kind === "ht" ? current.tapParam : "A");
  const [moLayer, setMoLayer] = useState(
    current?.kind === "mo" ? current.layer : layers[1]?.id ?? 0
  );

  function handleOpenChange(next: boolean) {
    if (next) {
      setTab(
        current?.kind === "ht"
          ? "ht"
          : current?.kind === "mo"
            ? "mo"
            : current?.kind === "trans"
              ? "trans"
              : "kp"
      );
      setKpCode(current?.kind === "kp" ? current.keycode : "A");
      setHtDef(current?.kind === "ht" ? current.defId : defs[0]?.id ?? "");
      setHtHold(current?.kind === "ht" ? current.holdParam : "LSHIFT");
      setHtTap(current?.kind === "ht" ? current.tapParam : "A");
      setMoLayer(current?.kind === "mo" ? current.layer : layers[1]?.id ?? 0);
    }
    setOpen(next);
  }

  function commit() {
    if (tab === "kp") setBinding(layerId, position, { kind: "kp", keycode: kpCode });
    else if (tab === "mo") setBinding(layerId, position, { kind: "mo", layer: moLayer });
    else if (tab === "trans") setBinding(layerId, position, { kind: "trans" });
    else if (tab === "ht" && htDef) {
      setBinding(layerId, position, {
        kind: "ht",
        defId: htDef,
        holdParam: htHold,
        tapParam: htTap,
      });
    }
  }

  const inputClass =
    "w-full bg-transparent text-[13px] font-mono text-zinc-100 outline-none border-b border-white/[0.08] focus:border-blue-400/50 pb-1 transition-colors";

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="bg-zinc-950 ring-1 ring-white/[0.08] rounded-md shadow-2xl shadow-black/50 p-5 w-80 z-50"
          sideOffset={6}
        >
          <div className="flex items-baseline justify-between mb-4">
            <div className="label-eyebrow">Binding</div>
            <div className="font-mono text-[11px] text-zinc-600 num-tabular">
              pos {position} · L{layerId}
            </div>
          </div>

          <div className="flex gap-5 mb-4 text-[11px] tracking-wider uppercase">
            {(["kp", "ht", "mo", "trans"] as const).map((t) => (
              <button
                key={t}
                className={`transition-colors ${
                  tab === t ? "text-blue-300" : "text-zinc-600 hover:text-zinc-400"
                }`}
                onClick={() => setTab(t)}
              >
                {TAB_LABEL[t]}
              </button>
            ))}
          </div>

          <div className="min-h-[110px]">
            {tab === "kp" ? (
              <div className="space-y-3">
                <input
                  value={kpCode}
                  onChange={(e) => setKpCode(e.target.value.toUpperCase())}
                  className={inputClass}
                />
                <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                  {COMMON_KEYCODES.map((k) => (
                    <button
                      key={k}
                      className="font-mono text-[11px] text-zinc-500 hover:text-blue-300 transition-colors"
                      onClick={() => setKpCode(k)}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {tab === "ht" ? (
              <div className="space-y-4">
                <div>
                  <div className="label-eyebrow mb-1.5">Definition</div>
                  <select
                    value={htDef}
                    onChange={(e) => setHtDef(e.target.value)}
                    className="w-full bg-transparent text-[13px] text-zinc-100 outline-none border-b border-white/[0.08] focus:border-blue-400/50 pb-1 transition-colors"
                  >
                    {defs.map((d) => (
                      <option
                        key={d.id}
                        value={d.id}
                        className="bg-zinc-900 text-zinc-200"
                      >
                        {d.id} — {d.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="label-eyebrow mb-1.5">Hold param</div>
                  <input
                    value={htHold}
                    onChange={(e) => setHtHold(e.target.value.toUpperCase())}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-x-2.5 gap-y-1.5 mt-2">
                    {COMMON_MODS.map((m) => (
                      <button
                        key={m}
                        className="font-mono text-[10px] text-zinc-500 hover:text-blue-300 transition-colors"
                        onClick={() => setHtHold(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="label-eyebrow mb-1.5">Tap param</div>
                  <input
                    value={htTap}
                    onChange={(e) => setHtTap(e.target.value.toUpperCase())}
                    className={inputClass}
                  />
                </div>
              </div>
            ) : null}

            {tab === "mo" ? (
              <div>
                <div className="label-eyebrow mb-1.5">Layer</div>
                <select
                  value={moLayer}
                  onChange={(e) => setMoLayer(Number(e.target.value))}
                  className="w-full bg-transparent text-[13px] text-zinc-100 outline-none border-b border-white/[0.08] focus:border-blue-400/50 pb-1 transition-colors"
                >
                  {layers.map((l) => (
                    <option
                      key={l.id}
                      value={l.id}
                      className="bg-zinc-900 text-zinc-200"
                    >
                      Layer {l.id} — {l.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {tab === "trans" ? (
              <div className="text-[12px] text-zinc-500 leading-relaxed">
                Falls through to lower layers — useful for non-base layers where
                most positions should inherit.
              </div>
            ) : null}
          </div>

          <div className="flex gap-1 mt-5 -mx-1">
            <Popover.Close asChild>
              <Button variant="primary" onClick={commit}>
                Apply
              </Button>
            </Popover.Close>
            <Popover.Close asChild>
              <Button variant="ghost" onClick={() => clearBinding(layerId, position)}>
                Clear
              </Button>
            </Popover.Close>
            <Popover.Close asChild>
              <Button variant="ghost">Cancel</Button>
            </Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
