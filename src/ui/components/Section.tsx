import type { ReactNode } from "react";

/**
 * Borderless section with an eyebrow label. The whole UI is structured by
 * stacking these — no panel chrome, just typographic hierarchy and spacing.
 */
export function Section({
  label,
  meta,
  children,
  className = "",
}: {
  label: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="label-eyebrow">{label}</h2>
        {meta ? <div className="text-xs text-zinc-500 num-tabular">{meta}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}
