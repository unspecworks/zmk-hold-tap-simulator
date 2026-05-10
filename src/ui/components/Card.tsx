import type { ReactNode } from "react";

export function Card({ title, children, className = "" }: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-white border border-zinc-200 rounded p-2 ${className}`}>
      {title ? (
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 mb-1">{title}</h3>
      ) : null}
      {children}
    </section>
  );
}
