import { BUILTIN_SCENARIOS } from "@/scenarios/builtin";
import { useCustomScenariosStore } from "@/state/customScenariosStore";
import { useSimStore } from "@/state/simStore";

export function ScenarioHeader() {
  const activeId = useSimStore((s) => s.activeScenarioId);
  const custom = useCustomScenariosStore((s) => s.customScenarios);
  const all = [...BUILTIN_SCENARIOS, ...custom];
  const active = all.find((s) => s.id === activeId);

  if (!active) {
    return (
      <div>
        <h2 className="label-eyebrow mb-2">No scenario</h2>
        <div className="text-zinc-500 text-sm">
          좌측에서 시나리오를 선택하세요.
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="label-eyebrow">Scenario</span>
        <span className="font-mono text-[11px] text-zinc-600">{active.category}</span>
      </div>
      <div className="text-[20px] font-medium text-zinc-100 leading-tight">
        {active.name}
      </div>
      {active.description ? (
        <div className="text-[12px] text-zinc-500 mt-1.5 max-w-2xl leading-relaxed">
          {active.description}
        </div>
      ) : null}
    </div>
  );
}
