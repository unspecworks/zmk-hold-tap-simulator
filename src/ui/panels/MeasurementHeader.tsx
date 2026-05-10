import { useEffect, useState } from "react";
import { useRecommendationStore } from "@/state/recommendationStore";

function fmtElapsed(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}분 ${s % 60}초` : `${s}초`;
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-[11px] tracking-wider uppercase text-zinc-600">{label}</span>
      <span className="font-mono text-[12px] num-tabular text-zinc-300">{value}</span>
    </div>
  );
}

export function MeasurementHeader() {
  const window = useRecommendationStore((s) => s.window);
  const [now, setNow] = useState(performance.now());
  useEffect(() => {
    const id = globalThis.setInterval(() => setNow(performance.now()), 1000);
    return () => globalThis.clearInterval(id);
  }, []);
  const elapsed = now - window.startedAt;
  const runs = window.signals.completedRunCount;
  const decisions = window.signals.htDecisionCount;

  return (
    <div className="space-y-1.5">
      <Row label="window" value={fmtElapsed(elapsed)} />
      <Row label="completed runs" value={runs} />
      <Row label="ht decisions" value={decisions} />
      <button
        onClick={() => useRecommendationStore.getState().resetWindow("user-reset")}
        className="mt-1.5 text-[11px] tracking-wider uppercase text-zinc-500 hover:text-zinc-200"
      >
        ↻ 측정 리셋
      </button>
    </div>
  );
}
