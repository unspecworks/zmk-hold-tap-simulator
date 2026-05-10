import { AppHeader } from "@/ui/panels/AppHeader";
import { HoldTapList } from "@/ui/panels/HoldTapList";
import { ScenarioBrowser } from "@/ui/panels/ScenarioBrowser";
import { ScenarioHeader } from "@/ui/panels/ScenarioHeader";
import { PromptPanel } from "@/ui/panels/PromptPanel";
import { VirtualKeyboard } from "@/ui/panels/VirtualKeyboard";
import { RecordControls } from "@/ui/panels/RecordControls";
import { ActiveHoldTapCard } from "@/ui/panels/ActiveHoldTapCard";
import { CaptureQueueCard } from "@/ui/panels/CaptureQueueCard";
import { HidOutputStream } from "@/ui/panels/HidOutputStream";
import { TraceLog } from "@/ui/panels/TraceLog";
import { RecommendationPanel } from "@/ui/panels/RecommendationPanel";
import { RevertToast } from "@/ui/panels/RevertToast";
import { HelpPage } from "@/ui/panels/HelpPage";
import { useSimulationEffects } from "@/ui/hooks/useSimulationEffects";
import { useUiStore } from "@/state/uiStore";

export default function App() {
  useSimulationEffects();
  const view = useUiStore((s) => s.currentView);
  const isHelp = view === "help";

  return (
    <div className="relative h-screen overflow-hidden bg-[#07080b]">
      {/* Ambient glows — mechanical-keyboard underglow vibe. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-[28%] -right-[14%] h-[680px] w-[680px] rounded-full bg-indigo-500/[0.07] blur-[120px]" />
        <div className="absolute -bottom-[20%] -left-[18%] h-[520px] w-[520px] rounded-full bg-amber-400/[0.04] blur-[120px]" />
        <div className="absolute top-[40%] left-[40%] h-[400px] w-[400px] rounded-full bg-rose-500/[0.025] blur-[120px]" />
      </div>

      {/* Simulator view */}
      <div
        aria-hidden={isHelp}
        className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-out ${
          isHelp
            ? "opacity-0 -translate-y-2 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
        <div className="relative h-full flex flex-col">
          <AppHeader />

          <div className="grid grid-cols-[280px_1fr_360px] gap-14 px-12 pb-10 pt-2 flex-1 min-h-0 overflow-hidden">
            <aside className="overflow-y-auto pr-2 space-y-12">
              <HoldTapList />
              <ScenarioBrowser />
            </aside>

            <main className="overflow-y-auto pr-2 space-y-10">
              <ScenarioHeader />
              <PromptPanel />
              <div className="overflow-x-auto pb-2 flex justify-center">
                <VirtualKeyboard />
              </div>
              <RecordControls />
              <RecommendationPanel />
            </main>

            <aside className="overflow-y-auto space-y-10">
              <ActiveHoldTapCard />
              <CaptureQueueCard />
              <HidOutputStream />
              <TraceLog />
            </aside>
          </div>
        </div>
      </div>

      {/* Help view */}
      <div
        aria-hidden={!isHelp}
        className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-out ${
          isHelp
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-2 pointer-events-none"
        }`}
      >
        <HelpPage />
      </div>

      {!isHelp ? <RevertToast /> : null}
    </div>
  );
}
