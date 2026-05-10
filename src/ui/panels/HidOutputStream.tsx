import { useSimStore } from "@/state/simStore";
import { Section } from "@/ui/components/Section";

export function HidOutputStream() {
  const output = useSimStore((s) => s.output);
  return (
    <Section label="HID Output" meta={`${output.length}`}>
      {output.length === 0 ? (
        <div className="text-[12px] text-zinc-700">none</div>
      ) : (
        <div className="font-mono text-[12px] leading-relaxed flex flex-wrap gap-x-1 gap-y-0.5">
          {output.map((h, i) => (
            <span
              key={i}
              className={h.kind === "press" ? "text-emerald-300" : "text-rose-300"}
            >
              {h.code}
              <span className="text-zinc-600">{h.kind === "press" ? "↓" : "↑"}</span>
            </span>
          ))}
        </div>
      )}
    </Section>
  );
}
