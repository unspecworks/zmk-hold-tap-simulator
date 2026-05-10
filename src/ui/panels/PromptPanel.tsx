import { useMemo } from "react";
import { BUILTIN_SCENARIOS } from "@/scenarios/builtin";
import { useCustomScenariosStore } from "@/state/customScenariosStore";
import { useSimStore } from "@/state/simStore";
import {
  hidToVerifyInput,
  verifyAgainstPrompt,
  isVerifiableScenario,
  type CharStatus,
} from "@/scenarios/verification";
import { WordSequenceRunner } from "./WordSequenceRunner";
import { InfiniteWordSequenceRunner } from "./InfiniteWordSequenceRunner";
import { ShortcutRunner } from "./ShortcutRunner";

const STATUS_CLASS: Record<CharStatus, string> = {
  pending: "text-zinc-700",
  correct: "text-emerald-300",
  wrong: "text-rose-400",
};

export function PromptPanel() {
  const activeId = useSimStore((s) => s.activeScenarioId);
  const output = useSimStore((s) => s.output);
  const custom = useCustomScenariosStore((s) => s.customScenarios);

  const active = useMemo(() => {
    const all = [...BUILTIN_SCENARIOS, ...custom];
    return all.find((s) => s.id === activeId);
  }, [activeId, custom]);

  const verification = useMemo(() => {
    if (!active) return null;
    if (!isVerifiableScenario(active.category)) return null;
    const v = hidToVerifyInput(active.category, output);
    return { ...v, ...verifyAgainstPrompt(active.prompt, v.committed + v.preedit) };
  }, [active, output]);

  if (!active) return null;

  if (active.kind === "word-sequence") {
    return <WordSequenceRunner key={active.id} scenario={active} />;
  }

  if (active.kind === "infinite-words") {
    return <InfiniteWordSequenceRunner key={active.id} scenario={active} />;
  }

  // Shortcut scenarios get an auto-completing runner.
  if (active.category === "shortcut") {
    return <ShortcutRunner key={active.id} scenario={active} />;
  }

  // Other non-verifiable categories — show plain prompt.
  if (!verification) {
    return (
      <div className="py-12 text-center text-[44px] font-mono tracking-tight text-zinc-300">
        {active.prompt}
      </div>
    );
  }

  return (
    <div className="py-8 text-center select-none">
      {/* Top: prompt with per-char status. Reference target — never changes shape. */}
      <div className="text-[44px] font-mono tracking-tight leading-none">
        {verification.chars.map((c, i) => {
          const isCursor = i === verification.cursorIndex;
          return (
            <span
              key={i}
              className={`relative inline-block ${STATUS_CLASS[c.status]} ${
                isCursor ? "text-zinc-100" : ""
              }`}
            >
              {c.ch === " " ? <span className="text-zinc-700/70">·</span> : c.ch}
              {isCursor ? (
                <span
                  aria-hidden
                  className="absolute -bottom-2 left-0 right-0 h-px bg-blue-400 animate-pulse"
                />
              ) : null}
            </span>
          );
        })}
      </div>

      {/* Bottom: actual input — committed text + IME preedit. Smaller, dimmer.
          For English the preedit is always empty so this just mirrors typed
          progress in muted style. For Korean the preedit shows the syllable
          being composed in real time, distinct from committed (italic blue). */}
      <div className="mt-6 text-[22px] font-mono tracking-tight leading-none min-h-[1em] text-zinc-500">
        {verification.committed.length === 0 && verification.preedit.length === 0 ? (
          <span className="text-zinc-700/60">…</span>
        ) : (
          <>
            <span className="text-zinc-300">
              {verification.committed.replace(/ /g, " ")}
            </span>
            {verification.preedit ? (
              <span className="text-blue-300/80 italic">
                {verification.preedit}
              </span>
            ) : null}
            <span
              aria-hidden
              className="inline-block w-px h-[0.9em] align-text-bottom bg-blue-400/60 ml-0.5 animate-pulse"
            />
          </>
        )}
      </div>

      {/* Status counter. */}
      <div className="mt-7 flex items-center justify-center gap-6 text-[11px] tracking-wider uppercase font-mono num-tabular">
        {verification.isComplete ? (
          <span className="text-emerald-400">✓ complete</span>
        ) : (
          <span className="text-zinc-500">
            <span className="text-zinc-300">{verification.cursorIndex}</span>
            <span className="text-zinc-700"> / </span>
            <span>{active.prompt.length}</span>
          </span>
        )}
        {verification.preedit ? (
          <span className="text-blue-300/70">composing</span>
        ) : null}
        {verification.hasErrors ? (
          <span className="text-rose-400">errors</span>
        ) : null}
      </div>
    </div>
  );
}
