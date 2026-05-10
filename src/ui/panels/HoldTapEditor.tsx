import { useEffect, useState } from "react";
import type { Flavor, HoldTapDefinition } from "@/core/types";
import { Toggle } from "@/ui/components/Toggle";
import { Slider } from "@/ui/components/Slider";
import { parseHoldTriggerInput } from "./keyPositionPicker.helpers";
import { useConfigStore } from "@/state/configStore";
import { PRESETS } from "@/layouts/presets";
import { KeyPositionPicker } from "./KeyPositionPicker";
import { ParamInfoTooltip } from "./ParamInfoTooltip";

const FLAVORS: Flavor[] = [
  "hold-preferred",
  "balanced",
  "tap-preferred",
  "tap-unless-interrupted",
];

type Props = {
  def: HoldTapDefinition;
  onChange(patch: Partial<HoldTapDefinition>): void;
  onDelete(): void;
};

function FieldLabel({ children }: { children: string }) {
  return <span className="label-eyebrow block mb-1.5">{children}</span>;
}

export function HoldTapEditor({ def, onChange, onDelete }: Props) {
  const [triggerRaw, setTriggerRaw] = useState(def.holdTriggerKeyPositions.join(","));
  useEffect(() => {
    setTriggerRaw(def.holdTriggerKeyPositions.join(","));
  }, [def.id, def.holdTriggerKeyPositions]);

  function commitTriggerPositions(s: string) {
    onChange({ holdTriggerKeyPositions: parseHoldTriggerInput(s) });
  }

  const [pickerOpen, setPickerOpen] = useState(false);
  const layoutId = useConfigStore((s) => s.layoutId);
  const layout =
    PRESETS.find((p) => p.layout.id === layoutId)?.layout ?? PRESETS[0]!.layout;

  return (
    <div className="space-y-5 pl-5 border-l border-white/[0.06]">
      <label className="block">
        <FieldLabel>Display name</FieldLabel>
        <input
          type="text"
          className="w-full bg-transparent text-sm text-zinc-200 outline-none border-b border-white/[0.06] focus:border-blue-400/40 pb-1 transition-colors"
          value={def.displayName}
          onChange={(e) => onChange({ displayName: e.target.value })}
        />
      </label>

      <div>
        <FieldLabel>Kind</FieldLabel>
        <div className="flex gap-4">
          {(["mod-tap", "layer-tap"] as const).map((k) => (
            <button
              key={k}
              onClick={() => onChange({ kind: k })}
              className={`text-[12px] font-mono transition-colors ${
                def.kind === k
                  ? "text-blue-300"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="label-eyebrow flex items-center gap-1 mb-1.5">
          Flavor <ParamInfoTooltip parameter="flavor" />
        </span>
        <div className="flex flex-col gap-1.5">
          {FLAVORS.map((f) => (
            <button
              key={f}
              onClick={() => onChange({ flavor: f })}
              className={`text-left text-[12px] font-mono transition-colors ${
                def.flavor === f
                  ? "text-blue-300"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {def.flavor === f ? "▸ " : "  "}
              {f}
            </button>
          ))}
        </div>
      </div>

      <Slider
        label="tapping-term-ms"
        labelAddon={<ParamInfoTooltip parameter="tappingTermMs" />}
        value={def.tappingTermMs}
        min={50}
        max={500}
        step={10}
        unit="ms"
        onChange={(n) => onChange({ tappingTermMs: n })}
      />

      <Slider
        label="quick-tap-ms"
        labelAddon={<ParamInfoTooltip parameter="quickTapMs" />}
        value={def.quickTapMs}
        min={0}
        max={500}
        step={5}
        unit="ms"
        offValue={-1}
        onChange={(n) => onChange({ quickTapMs: n })}
      />

      <Slider
        label="require-prior-idle-ms"
        labelAddon={<ParamInfoTooltip parameter="requirePriorIdleMs" />}
        value={def.requirePriorIdleMs}
        min={0}
        max={500}
        step={5}
        unit="ms"
        offValue={-1}
        onChange={(n) => onChange({ requirePriorIdleMs: n })}
      />

      <div className="space-y-2.5 pt-1">
        <Toggle
          label="hold-while-undecided"
          labelAddon={<ParamInfoTooltip parameter="holdWhileUndecided" />}
          checked={def.holdWhileUndecided}
          onChange={(v) => onChange({ holdWhileUndecided: v })}
        />
        <Toggle
          label="hold-while-undecided-linger"
          labelAddon={<ParamInfoTooltip parameter="holdWhileUndecidedLinger" />}
          checked={def.holdWhileUndecidedLinger}
          disabled={!def.holdWhileUndecided}
          onChange={(v) => onChange({ holdWhileUndecidedLinger: v })}
        />
        <Toggle
          label="retro-tap"
          labelAddon={<ParamInfoTooltip parameter="retroTap" />}
          checked={def.retroTap}
          onChange={(v) => onChange({ retroTap: v })}
        />
      </div>

      <div className="block">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="label-eyebrow flex items-center gap-1">
            hold-trigger-key-positions <ParamInfoTooltip parameter="holdTriggerKeyPositions" />
          </span>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="text-[10px] uppercase tracking-wider text-zinc-500 hover:text-blue-300 transition-colors"
          >
            pick…
          </button>
        </div>
        <input
          type="text"
          placeholder="comma-separated, e.g. 16,17,18,19"
          className="w-full bg-transparent text-[12px] font-mono text-zinc-200 outline-none border-b border-white/[0.06] focus:border-blue-400/40 pb-1 transition-colors placeholder:text-zinc-700"
          value={triggerRaw}
          onChange={(e) => setTriggerRaw(e.target.value)}
          onBlur={() => commitTriggerPositions(triggerRaw)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
        />
      </div>

      <Toggle
        label="hold-trigger-on-release"
        labelAddon={<ParamInfoTooltip parameter="holdTriggerOnRelease" />}
        checked={def.holdTriggerOnRelease}
        disabled={def.holdTriggerKeyPositions.length === 0}
        onChange={(v) => onChange({ holdTriggerOnRelease: v })}
      />

      <button
        className="text-[11px] tracking-wider uppercase text-zinc-700 hover:text-rose-400 transition-colors"
        onClick={() => {
          if (confirm(`Delete "${def.displayName}"?`)) onDelete();
        }}
      >
        delete definition
      </button>

      <KeyPositionPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        layout={layout}
        selected={def.holdTriggerKeyPositions}
        onSave={(next) => {
          onChange({ holdTriggerKeyPositions: next });
          setTriggerRaw(next.join(","));
        }}
      />
    </div>
  );
}
