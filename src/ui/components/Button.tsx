import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Shortcut } from "./Shortcut";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "text-blue-300 hover:text-blue-200",
  secondary: "text-zinc-300 hover:text-zinc-100",
  ghost: "text-zinc-500 hover:text-zinc-300",
  danger: "text-rose-400 hover:text-rose-300",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  shortcut?: string;
  children: ReactNode;
};

export function Button({
  variant = "secondary",
  shortcut,
  className = "",
  children,
  ...rest
}: Props) {
  return (
    <button
      className={`group inline-flex items-center gap-2 px-3 py-1.5 text-sm rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed bg-white/[0.03] hover:bg-white/[0.06] disabled:hover:bg-white/[0.03] ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      <span>{children}</span>
      {shortcut ? <Shortcut keys={shortcut} className="opacity-70 group-hover:opacity-100" /> : null}
    </button>
  );
}
