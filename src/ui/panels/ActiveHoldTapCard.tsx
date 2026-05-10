import { useSimStore, getRuntimeStartTime } from "@/state/simStore";
import { useConfigStore } from "@/state/configStore";
import { Section } from "@/ui/components/Section";

const STATUS_COLOR: Record<string, string> = {
  undecided: "text-amber-300",
  tap: "text-emerald-300",
  "hold-interrupt": "text-violet-300",
  "hold-timer": "text-violet-300",
};

const STATUS_LABEL: Record<string, string> = {
  undecided: "undecided",
  tap: "tap",
  "hold-interrupt": "hold · interrupt",
  "hold-timer": "hold · timer",
};

function Row({
  label,
  value,
  valueClass = "text-zinc-200",
}: {
  label: string;
  value: string | number;
  valueClass?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-[11px] tracking-wider uppercase text-zinc-600">{label}</span>
      <span className={`font-mono text-[12px] num-tabular ${valueClass}`}>{value}</span>
    </div>
  );
}

export function ActiveHoldTapCard() {
  const live = useSimStore((s) => s.live);
  const defs = useConfigStore((s) => s.holdTapDefs);
  const ht = live.lastHoldTap;

  if (!ht) {
    return (
      <Section label="Active HT">
        <div className="text-[12px] text-zinc-700">idle</div>
      </Section>
    );
  }

  const isUndecided = live.undecidedHT?.position === ht.position;
  const isHeld = live.heldHoldTaps.includes(ht.position);
  const isActive = isUndecided || isHeld;
  const isHoldTriggered = ht.status === "hold-interrupt" || ht.status === "hold-timer";

  const def = defs.find((d) => d.id === ht.defId);
  const term = def?.tappingTermMs ?? 0;
  // All HT timestamps are sim-time (relative to runtime start). Convert wall
  // clock to the same frame before subtracting.
  const simNow = performance.now() - getRuntimeStartTime();
  const elapsed = isUndecided
    ? Math.max(0, Math.min(term, simNow - ht.timestamp))
    : ht.decidedAt !== undefined
      ? Math.max(0, Math.min(term, ht.decidedAt - ht.timestamp))
      : term;
  const progress = term > 0 ? (elapsed / term) * 100 : 0;

  return (
    <Section
      label="Active HT"
      meta={
        isHoldTriggered ? (
          <span className="flex items-center gap-1.5 text-violet-300">
            <span className="relative flex h-1.5 w-1.5">
              {isActive ? (
                <span className="absolute inset-0 rounded-full bg-violet-400 animate-ping opacity-75" />
              ) : null}
              <span className="relative rounded-full h-1.5 w-1.5 bg-violet-400" />
            </span>
            <span className="text-[10px] tracking-wider uppercase">hold</span>
          </span>
        ) : isActive ? (
          <span className="text-[10px] tracking-wider uppercase text-amber-300">live</span>
        ) : (
          <span className="text-[10px] tracking-wider uppercase text-zinc-700">released</span>
        )
      }
    >
      <div className={`space-y-2.5 transition-opacity duration-300 ${isActive ? "" : "opacity-40"}`}>
        <Row label="pos" value={ht.position} valueClass="text-blue-300" />
        <Row label="def" value={def?.displayName ?? "?"} valueClass="text-zinc-300" />
        <Row label="flavor" value={def?.flavor ?? "?"} valueClass="text-zinc-400" />
        <Row
          label="status"
          value={STATUS_LABEL[ht.status] ?? ht.status}
          valueClass={STATUS_COLOR[ht.status] ?? "text-zinc-200"}
        />
        {isHoldTriggered ? (
          <Row label="hold key" value={ht.paramHold} valueClass="text-violet-300" />
        ) : (
          <Row label="tap key" value={ht.paramTap} valueClass="text-emerald-300/70" />
        )}
        <div className="pt-3 space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] tracking-wider uppercase text-zinc-600">term</span>
            <span className="font-mono num-tabular text-[13px]">
              <span
                className={
                  isUndecided
                    ? "text-amber-300"
                    : isHoldTriggered
                      ? "text-violet-300"
                      : "text-zinc-200"
                }
              >
                {Math.round(elapsed)}
              </span>
              <span className="text-zinc-700"> / {term}</span>
              <span className="text-zinc-600"> ms</span>
            </span>
          </div>
          <div className="h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isUndecided
                  ? "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.5)]"
                  : isHoldTriggered
                    ? "bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.6)]"
                    : "bg-emerald-300"
              }`}
              style={{ width: `${Math.max(2, progress)}%` }}
            />
          </div>
        </div>
      </div>
    </Section>
  );
}
