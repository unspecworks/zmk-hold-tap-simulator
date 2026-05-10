import type { ReactNode } from "react";

type Props = {
  label: string;
  labelAddon?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number | undefined;
  unit?: string | undefined;
  offValue?: number | undefined;
  onChange(next: number): void;
};

export function Slider({
  label,
  labelAddon,
  value,
  min,
  max,
  step = 1,
  unit = "",
  offValue,
  onChange,
}: Props) {
  const isOff = offValue !== undefined && value === offValue;
  const display = isOff ? "off" : `${value}${unit}`;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="flex items-center gap-1 text-[12px] text-zinc-400">{label}{labelAddon}</span>
        <span
          className={`font-mono text-[12px] num-tabular ${
            isOff ? "text-zinc-600" : "text-zinc-200"
          }`}
        >
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={isOff ? min : value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full appearance-none bg-transparent cursor-pointer
          [&::-webkit-slider-runnable-track]:h-px
          [&::-webkit-slider-runnable-track]:bg-white/[0.08]
          [&::-webkit-slider-runnable-track]:rounded-full
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:h-3
          [&::-webkit-slider-thumb]:w-3
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-blue-400
          [&::-webkit-slider-thumb]:-mt-[5px]
          [&::-webkit-slider-thumb]:transition-transform
          [&::-webkit-slider-thumb]:hover:scale-110
          [&::-moz-range-track]:h-px
          [&::-moz-range-track]:bg-white/[0.08]
          [&::-moz-range-thumb]:h-3
          [&::-moz-range-thumb]:w-3
          [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:bg-blue-400
          [&::-moz-range-thumb]:border-0"
      />
      {offValue !== undefined ? (
        <button
          className="text-[10px] tracking-wider uppercase text-zinc-600 hover:text-zinc-300 transition-colors"
          onClick={() => onChange(isOff ? min : offValue)}
        >
          {isOff ? "enable" : "disable"}
        </button>
      ) : null}
    </div>
  );
}
