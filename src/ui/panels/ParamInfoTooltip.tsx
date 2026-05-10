import * as Tooltip from "@radix-ui/react-tooltip";
import type { HoldTapDefinition } from "@/core/types";
import { findDescription } from "@/core/recommendation/paramDescriptions";

export function ParamInfoTooltip({ parameter }: { parameter: keyof HoldTapDefinition }) {
  const desc = findDescription(parameter);
  if (!desc) return null;
  return (
    <Tooltip.Provider delayDuration={200}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button type="button" className="text-slate-400 hover:text-slate-200 text-xs" aria-label={`${desc.displayName} 설명`}>
            ⓘ
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="max-w-xs rounded-md bg-slate-900 px-3 py-2 text-xs text-slate-100 shadow-lg" side="top">
            <div className="font-medium">{desc.displayName}</div>
            <div className="mt-1">{desc.long}</div>
            <div className="mt-1 text-slate-400">조정 시점: {desc.whenToTune}</div>
            <Tooltip.Arrow className="fill-slate-900" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
