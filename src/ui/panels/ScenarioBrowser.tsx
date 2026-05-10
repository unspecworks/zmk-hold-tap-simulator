import { BUILTIN_SCENARIOS } from "@/scenarios/builtin";
import { useCustomScenariosStore } from "@/state/customScenariosStore";
import { useSimStore } from "@/state/simStore";
import type { Scenario } from "@/scenarios/types";
import { Section } from "@/ui/components/Section";

const CATEGORY_LABEL: Record<Scenario["category"], string> = {
  "typing-en": "en",
  "typing-ko": "ko",
  shortcut: "shortcut",
  custom: "custom",
};

const CATEGORY_COLOR: Record<Scenario["category"], string> = {
  "typing-en": "text-emerald-400/70",
  "typing-ko": "text-amber-400/70",
  shortcut: "text-violet-400/70",
  custom: "text-zinc-500",
};

export function ScenarioBrowser() {
  const custom = useCustomScenariosStore((s) => s.customScenarios);
  const activeId = useSimStore((s) => s.activeScenarioId);
  const setActive = useSimStore((s) => s.setActiveScenario);

  const all = [...BUILTIN_SCENARIOS, ...custom];
  const grouped = new Map<Scenario["category"], Scenario[]>();
  for (const s of all) {
    if (!grouped.has(s.category)) grouped.set(s.category, []);
    grouped.get(s.category)!.push(s);
  }

  return (
    <Section label="Scenarios" meta={`${all.length}`}>
      <div className="space-y-5">
        {[...grouped].map(([cat, scenarios]) => (
          <div key={cat}>
            <div
              className={`text-[10px] tracking-wider uppercase font-mono mb-1.5 ${CATEGORY_COLOR[cat]}`}
            >
              {CATEGORY_LABEL[cat]}
            </div>
            <ul className="space-y-px">
              {scenarios.map((s) => {
                const active = activeId === s.id;
                return (
                  <li key={s.id}>
                    <button
                      className={`w-full text-left text-[13px] py-0.5 transition-colors ${
                        active ? "text-blue-300" : "text-zinc-400 hover:text-zinc-200"
                      }`}
                      onClick={() => setActive(s.id)}
                    >
                      {active ? "▸ " : "  "}
                      {s.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
