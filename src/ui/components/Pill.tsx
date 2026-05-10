import type { ReactNode } from "react";

export function Pill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] tracking-wider uppercase font-mono text-blue-300/80 bg-blue-400/10 rounded ${className}`}
    >
      {children}
    </span>
  );
}
