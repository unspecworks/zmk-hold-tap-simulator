import { useSimStore } from "@/state/simStore";
import { useUiStore } from "@/state/uiStore";
import { Button } from "@/ui/components/Button";
import { resolveIntent } from "@/scenarios/resolveIntent";

export function RecordControls() {
  const reset = useSimStore((s) => s.reset);
  const activeScenarioId = useSimStore((s) => s.activeScenarioId);
  const completeScenarioRun = useSimStore((s) => s.completeScenarioRun);
  const platform = useUiStore((s) => s.platform);

  function handleComplete() {
    const intent = resolveIntent(activeScenarioId, platform);
    completeScenarioRun(intent);
  }

  return (
    <div className="flex items-center gap-4">
      <Button variant="ghost" onClick={reset} shortcut="ESC">
        Reset
      </Button>
      <Button
        variant="ghost"
        onClick={handleComplete}
        disabled={!activeScenarioId}
      >
        측정 완료
      </Button>
      <div className="ml-auto flex items-center gap-2 text-[11px] tracking-wider uppercase font-mono">
        {activeScenarioId ? (
          <>
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
              <span className="relative rounded-full h-1.5 w-1.5 bg-emerald-400" />
            </span>
            <span className="text-emerald-300">live</span>
            <span className="text-zinc-700">·</span>
            <span className="text-zinc-500">page focus required</span>
          </>
        ) : (
          <span className="text-zinc-600">select scenario</span>
        )}
      </div>
    </div>
  );
}
