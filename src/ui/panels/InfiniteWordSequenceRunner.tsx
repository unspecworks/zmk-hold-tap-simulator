import { useEffect, useMemo, useState } from "react";
import type { Scenario, IntentStep } from "@/scenarios/types";
import { hidToVerifyInput, verifyAgainstPrompt, type CharStatus } from "@/scenarios/verification";
import { useSimStore } from "@/state/simStore";
import { buildIntentForPrompt } from "@/scenarios/buildIntentForPrompt";

const STATUS_CLASS: Record<CharStatus, string> = {
  pending: "text-zinc-700",
  correct: "text-emerald-300",
  wrong: "text-rose-400",
};

function pickRandom(pool: readonly string[], not?: string): string {
  if (pool.length === 0) return "";
  if (pool.length === 1) return pool[0]!;
  let pick = pool[Math.floor(Math.random() * pool.length)]!;
  let safety = 4;
  while (pick === not && safety-- > 0) {
    pick = pool[Math.floor(Math.random() * pool.length)]!;
  }
  return pick;
}

export function InfiniteWordSequenceRunner({ scenario }: { scenario: Scenario }) {
  const pool = scenario.wordPool ?? [];
  const [idx, setIdx] = useState(0);
  const [wordStart, setWordStart] = useState(0);
  const [done, setDone] = useState(false);
  const [currentWord, setCurrentWord] = useState(() => pickRandom(pool));
  const [accumulatedIntent, setAccumulatedIntent] = useState<IntentStep[]>([]);

  const output = useSimStore((s) => s.output);
  const finishRun = useSimStore((s) => s.completeScenarioRun);

  // If simStore.reset cleared output, snap wordStart back to 0 so subsequent
  // input is visible to verifyInput. Without this guard, output.slice(stale)
  // stays empty forever and the user can't advance.
  useEffect(() => {
    if (output.length < wordStart) setWordStart(0);
  }, [output.length, wordStart]);

  const wordEvents = useMemo(
    () => output.slice(wordStart),
    [output, wordStart],
  );

  const verifyInput = useMemo(
    () => hidToVerifyInput(scenario.category, wordEvents),
    [scenario.category, wordEvents],
  );

  const verification = useMemo(
    () =>
      currentWord
        ? verifyAgainstPrompt(currentWord, verifyInput.committed + verifyInput.preedit)
        : null,
    [currentWord, verifyInput.committed, verifyInput.preedit],
  );

  // Auto-advance to a new random word when the current one is covered.
  useEffect(() => {
    if (done) return;
    if (!verification) return;
    if (!verification.isComplete) return;

    const finishedIntent = buildIntentForPrompt(scenario.category, currentWord);
    setAccumulatedIntent((acc) => [...acc, ...finishedIntent]);

    setIdx((n) => n + 1);
    setWordStart(output.length);
    setCurrentWord((cur) => pickRandom(pool, cur));
  }, [verification, output.length, pool, done, currentWord, scenario.category]);

  if (pool.length === 0) return null;

  function skip() {
    if (done) return;
    setIdx((n) => n + 1);
    setWordStart(output.length);
    setCurrentWord((cur) => pickRandom(pool, cur));
  }

  function stop() {
    if (done) return;
    setDone(true);
    // Include intent for the word currently in progress so partial misfires count.
    const inProgress = currentWord
      ? buildIntentForPrompt(scenario.category, currentWord)
      : [];
    finishRun([...accumulatedIntent, ...inProgress]);
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-400">
        {idx} words
      </div>

      {done ? (
        <div className="text-center text-slate-400 py-4">완료</div>
      ) : (
        <div className="py-4 text-center select-none">
          <div className="text-[44px] font-mono tracking-tight leading-none">
            {verification
              ? verification.chars.map((c, i) => {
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
                })
              : <span>{currentWord}</span>}
          </div>

          <div className="mt-4 text-[20px] font-mono tracking-tight leading-none min-h-[1em] text-zinc-500">
            {verifyInput.committed.length === 0 && verifyInput.preedit.length === 0 ? (
              <span className="text-zinc-700/60">…</span>
            ) : (
              <>
                <span className="text-zinc-300">{verifyInput.committed.replace(/ /g, " ")}</span>
                {verifyInput.preedit ? (
                  <span className="text-blue-300/80 italic">{verifyInput.preedit}</span>
                ) : null}
                <span
                  aria-hidden
                  className="inline-block w-px h-[0.9em] align-text-bottom bg-blue-400/60 ml-0.5 animate-pulse"
                />
              </>
            )}
          </div>
        </div>
      )}

      <div className="flex gap-2 pt-2 text-[11px] tracking-wider uppercase">
        <button
          onClick={skip}
          disabled={done}
          className="text-zinc-500 hover:text-zinc-300 disabled:opacity-40"
        >
          ⏭ 다음 단어
        </button>
        <button
          onClick={stop}
          disabled={done}
          className="ml-auto text-zinc-500 hover:text-zinc-300 disabled:opacity-40"
        >
          ⏹ 시퀀스 종료
        </button>
      </div>
    </div>
  );
}
