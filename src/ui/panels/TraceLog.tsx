import { useSimStore } from "@/state/simStore";
import { Section } from "@/ui/components/Section";
import type { TraceEntry } from "@/core/types";

const TYPE_LABEL: Record<TraceEntry["type"], string> = {
  "ht-press": "ht",
  decide: "decide",
  capture: "capture",
  replay: "replay",
  output: "→",
  warning: "warn",
};

const TYPE_COLOR: Record<TraceEntry["type"], string> = {
  "ht-press": "text-blue-300",
  decide: "text-violet-300",
  capture: "text-amber-300/80",
  replay: "text-amber-300/80",
  output: "text-emerald-300",
  warning: "text-rose-300",
};

const RESULT_COLOR: Record<string, string> = {
  tap: "text-emerald-300",
  "hold-interrupt": "text-violet-300",
  "hold-timer": "text-violet-300",
};

function renderBody(t: TraceEntry) {
  switch (t.type) {
    case "ht-press":
      return (
        <>
          pos{t.position} <span className="text-zinc-600">def={t.defId}</span>
        </>
      );
    case "decide":
      return (
        <>
          {t.flavor} <span className="text-zinc-600">·</span> {t.moment}{" "}
          <span className="text-zinc-600">→</span>{" "}
          <span className={RESULT_COLOR[t.result] ?? "text-zinc-200"}>{t.result}</span>
        </>
      );
    case "capture":
      return (
        <>
          pos{t.position} <span className="text-zinc-600">{t.eventKind}</span>
        </>
      );
    case "replay":
      return (
        <>
          pos{t.position} <span className="text-zinc-600">{t.eventKind}</span>
        </>
      );
    case "output":
      return (
        <>
          {t.hid.code}{" "}
          <span className="text-zinc-600">{t.hid.kind === "press" ? "↓" : "↑"}</span>
        </>
      );
    case "warning":
      return <>{t.message}</>;
  }
}

export function TraceLog() {
  const trace = useSimStore((s) => s.trace);
  return (
    <Section label="Trace" meta={`${trace.length}`}>
      {trace.length === 0 ? (
        <div className="text-[12px] text-zinc-700">empty</div>
      ) : (
        <ol className="font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto space-y-0.5 pr-2">
          {trace.map((t, i) => (
            <li key={i} className="flex gap-3 num-tabular">
              <span className="text-zinc-700 w-10 text-right shrink-0">{t.t}</span>
              <span
                className={`${TYPE_COLOR[t.type]} w-12 shrink-0 uppercase text-[10px] tracking-wider`}
              >
                {TYPE_LABEL[t.type]}
              </span>
              <span className="text-zinc-300 flex-1 truncate">{renderBody(t)}</span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
