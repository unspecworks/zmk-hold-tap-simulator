import { useState } from "react";
import { useConfigStore } from "@/state/configStore";
import { Section } from "@/ui/components/Section";
import { HoldTapEditor } from "./HoldTapEditor";
import type { HoldTapDefinition } from "@/core/types";

function newDefaultDef(existingIds: Set<string>): HoldTapDefinition {
  let i = 1;
  while (existingIds.has(`ht_${i}`)) i += 1;
  return {
    id: `ht_${i}`,
    displayName: `Hold-Tap ${i}`,
    kind: "mod-tap",
    flavor: "balanced",
    tappingTermMs: 200,
    quickTapMs: -1,
    requirePriorIdleMs: -1,
    holdWhileUndecided: false,
    holdWhileUndecidedLinger: false,
    retroTap: false,
    holdTriggerKeyPositions: [],
    holdTriggerOnRelease: false,
  };
}

export function HoldTapList() {
  const defs = useConfigStore((s) => s.holdTapDefs);
  const add = useConfigStore((s) => s.addHoldTap);
  const update = useConfigStore((s) => s.updateHoldTap);
  const remove = useConfigStore((s) => s.removeHoldTap);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <Section label="Hold-Tap" meta={`${defs.length}`}>
      <ul className="space-y-px">
        {defs.length === 0 ? <li className="text-xs text-zinc-600">none</li> : null}
        {defs.map((d) => {
          const open = openId === d.id;
          return (
            <li key={d.id}>
              <button
                className={`w-full flex items-baseline gap-3 py-1.5 text-left transition-colors ${
                  open ? "text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                }`}
                onClick={() => setOpenId(open ? null : d.id)}
              >
                <span className="font-mono text-[12px] text-blue-300/80 w-12">{d.id}</span>
                <span className="flex-1 text-[13px] truncate">{d.displayName}</span>
                <span className="font-mono text-[11px] text-zinc-600">{d.flavor}</span>
              </button>
              {open ? (
                <div className="mt-2 mb-3">
                  <HoldTapEditor
                    def={d}
                    onChange={(patch) => update(d.id, patch)}
                    onDelete={() => {
                      remove(d.id);
                      setOpenId(null);
                    }}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <button
        className="mt-3 text-[11px] tracking-wider uppercase text-zinc-600 hover:text-blue-300 transition-colors"
        onClick={() => {
          const ids = new Set(defs.map((d) => d.id));
          add(newDefaultDef(ids));
        }}
      >
        + add definition
      </button>
    </Section>
  );
}
