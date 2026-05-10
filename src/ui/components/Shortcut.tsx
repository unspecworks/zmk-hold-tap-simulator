/**
 * Renders a keyboard-shortcut hint in dim, tracked text. Use beside button
 * labels or in legend rows.
 */
export function Shortcut({ keys, className = "" }: { keys: string; className?: string }) {
  return (
    <kbd
      className={`font-mono text-[10px] tracking-wider text-zinc-500 ${className}`}
    >
      {keys}
    </kbd>
  );
}
