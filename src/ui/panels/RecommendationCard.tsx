import { useState } from "react";
import type { RecommendationCard as Card } from "@/core/recommendation/types";
import { useConfigStore } from "@/state/configStore";
import { useRecommendationStore } from "@/state/recommendationStore";
import { ParamInfoTooltip } from "./ParamInfoTooltip";

const CONF_LABEL: Record<Card["confidence"], string> = {
  low: "low ●○○",
  medium: "medium ●●○",
  high: "high ●●●",
};

function formatValue(v: unknown): string {
  if (v === true) return "켜짐";
  if (v === false) return "꺼짐";
  if (v === -1) return "off";
  if (Array.isArray(v)) return v.length === 0 ? "(없음)" : `[${v.join(",")}]`;
  return String(v);
}

export function RecommendationCard({ card, groupSiblings }: { card: Card; groupSiblings: Card[] }) {
  const [showRaw, setShowRaw] = useState(false);
  const activeDefId = useRecommendationStore((s) => s.activeDefId);
  const updateHoldTap = useConfigStore((s) => s.updateHoldTap);

  function applyOne() {
    if (!activeDefId) return;
    const patch = { [card.parameter]: card.proposedValue } as Record<string, unknown>;
    updateHoldTap(activeDefId, patch as never, "applied-recommendation");
  }

  function applyAll() {
    if (!activeDefId) return;
    const patch: Record<string, unknown> = {};
    for (const c of groupSiblings) patch[c.parameter as string] = c.proposedValue;
    patch[card.parameter as string] = card.proposedValue;
    updateHoldTap(activeDefId, patch as never, "applied-recommendation");
  }

  function dismiss() {
    useRecommendationStore.getState().dismissRule(card.ruleId);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-1 label-eyebrow">
          {card.parameterDisplayName}
          <ParamInfoTooltip parameter={card.parameter} />
        </div>
        <span className="text-[11px] text-zinc-500 num-tabular">{CONF_LABEL[card.confidence]}</span>
      </div>

      {card.groupId ? (
        <div className="text-[11px] tracking-wider uppercase text-amber-400/80">
          {card.groupId} · 함께 적용 권장 ({groupSiblings.length + 1})
        </div>
      ) : null}

      <div className="font-mono text-[13px] leading-relaxed text-zinc-300">
        <span className="text-zinc-500">{formatValue(card.currentValue)}</span>
        <span className="text-zinc-600 mx-1.5">→</span>
        <span className="text-emerald-300">{formatValue(card.proposedValue)}</span>
      </div>

      <p className="text-[12px] text-zinc-400 leading-relaxed">{card.reason}</p>

      {card.confidence === "low" ? (
        <p className="text-[11px] text-zinc-600">데이터 표본 {card.sampleSize}건 기준 — 일반화 제한.</p>
      ) : null}

      <div className="flex items-center gap-4 pt-1 text-[11px] tracking-wider uppercase">
        <button onClick={applyOne} className="text-emerald-400 hover:text-emerald-200">적용</button>
        {card.groupId && groupSiblings.length > 0 ? (
          <button onClick={applyAll} className="text-emerald-300/80 hover:text-emerald-200">
            둘 다 적용
          </button>
        ) : null}
        <button onClick={dismiss} className="text-zinc-500 hover:text-zinc-300">무시</button>
        <button onClick={() => setShowRaw((v) => !v)} className="ml-auto text-zinc-600 hover:text-zinc-400">
          {showRaw ? "▴ 접기" : "더 보기 ▾"}
        </button>
      </div>

      {showRaw ? (
        <pre className="text-[10px] text-zinc-600 font-mono leading-snug">
ruleId: {card.ruleId}
sampleSize: {card.sampleSize}
        </pre>
      ) : null}
    </div>
  );
}
