import type { ReactNode } from "react";

type Props = {
  checked: boolean;
  onChange(next: boolean): void;
  label: string;
  labelAddon?: ReactNode;
  description?: string | undefined;
  disabled?: boolean | undefined;
};

export function Toggle({ checked, onChange, label, labelAddon, description, disabled = false }: Props) {
  return (
    <label
      className={`flex items-center gap-3 group cursor-pointer select-none ${
        disabled ? "opacity-30 cursor-not-allowed" : ""
      }`}
    >
      {/* Custom switch — pure text-color states, no border. */}
      <span className="relative inline-flex h-3 w-7 shrink-0 items-center">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          aria-hidden
          className={`absolute inset-0 rounded-full transition-colors ${
            checked ? "bg-blue-500/40" : "bg-white/[0.06] group-hover:bg-white/[0.1]"
          }`}
        />
        <span
          aria-hidden
          className={`absolute h-2 w-2 rounded-full transition-all ${
            checked ? "left-[18px] bg-blue-300" : "left-1 bg-zinc-500"
          }`}
        />
      </span>
      <span className="flex-1 min-w-0">
        <span className={`flex items-center gap-1 text-[13px] ${checked ? "text-zinc-200" : "text-zinc-400"}`}>
          {label}{labelAddon}
        </span>
        {description ? (
          <span className="block text-[11px] text-zinc-600 mt-0.5">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
