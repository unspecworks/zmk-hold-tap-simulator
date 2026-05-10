import { useEffect, useMemo } from "react";
import type { Scenario } from "@/scenarios/types";
import { useSimStore } from "@/state/simStore";
import { useUiStore } from "@/state/uiStore";
import { renderPromptForPlatform } from "@/scenarios/platformMapping";
import { resolveIntent } from "@/scenarios/resolveIntent";
import { matchIntentAgainstHid } from "@/core/recommendation/signals";

/**
 * Auto-completing runner for shortcut scenarios. Watches HID output, matches
 * each intent step against produced press groups, and submits the run as
 * soon as every step is satisfied (kind === "ok"). Misfires don't block
 * completion — the whole point of measuring is to capture them.
 */
export function ShortcutRunner({ scenario }: { scenario: Scenario }) {
  const platform = useUiStore((s) => s.platform);
  const output = useSimStore((s) => s.output);
  const finishRun = useSimStore((s) => s.completeScenarioRun);

  const intent = useMemo(
    () => resolveIntent(scenario.id, platform) ?? scenario.intentSequence ?? [],
    [scenario.id, scenario.intentSequence, platform],
  );
  const promptLabel = useMemo(
    () => renderPromptForPlatform(scenario.prompt, platform),
    [scenario.prompt, platform],
  );

  const matches = useMemo(
    () => matchIntentAgainstHid(intent, output),
    [intent, output],
  );

  // A step is "covered" once a corresponding HID press group exists for it,
  // regardless of whether that group hit the right key — the run still gets
  // submitted so misfires/typos can be measured.
  const coveredSteps = matches.filter((m) => m.kind !== "skipped").length;
  const isComplete = intent.length > 0 && coveredSteps >= intent.length;

  useEffect(() => {
    if (!isComplete) return;
    finishRun(intent);
  }, [isComplete, intent, finishRun]);

  if (intent.length === 0) {
    return (
      <div className="py-12 text-center text-[44px] font-mono tracking-tight text-zinc-300">
        {promptLabel}
      </div>
    );
  }

  return (
    <div className="py-8 text-center select-none">
      <div className="text-[44px] font-mono tracking-tight leading-none text-zinc-200">
        {promptLabel}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-[12px] tracking-wider uppercase font-mono">
        {intent.map((_, i) => {
          const m = matches[i];
          const status =
            !m || m.kind === "skipped"
              ? "pending"
              : m.kind === "ok"
              ? "ok"
              : "misfire";
          const cls =
            status === "pending"
              ? "border-zinc-700 text-zinc-700"
              : status === "ok"
              ? "border-emerald-400/60 text-emerald-300"
              : "border-amber-400/60 text-amber-300";
          return (
            <span
              key={i}
              className={`inline-flex h-6 min-w-6 items-center justify-center rounded border ${cls} px-2`}
            >
              {i + 1}
            </span>
          );
        })}
      </div>

      <div className="mt-4 text-[11px] tracking-wider uppercase font-mono">
        {isComplete ? (
          <span className="text-emerald-400">✓ complete</span>
        ) : (
          <span className="text-zinc-500">
            <span className="text-zinc-300">{coveredSteps}</span>
            <span className="text-zinc-700"> / </span>
            <span>{intent.length}</span>
          </span>
        )}
      </div>
    </div>
  );
}
