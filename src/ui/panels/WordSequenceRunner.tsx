import { useEffect, useMemo, useState } from "react";
import type { Scenario } from "@/scenarios/types";
import { hidToVerifyInput, verifyAgainstPrompt, type CharStatus } from "@/scenarios/verification";
import { useSimStore } from "@/state/simStore";
import { buildIntentForKoreanWord } from "@/scenarios/intentForKoreanWord";

const STATUS_CLASS: Record<CharStatus, string> = {
  pending: "text-zinc-700",
  correct: "text-emerald-300",
  wrong: "text-rose-400",
};

export function WordSequenceRunner({ scenario }: { scenario: Scenario }) {
  const words = scenario.words ?? [];
  const [idx, setIdx] = useState(0);
  // Index into simStore.output where the current word started. When the user
  // advances to the next word, this is updated to the current output length so
  // the next word's IME render starts fresh.
  const [wordStart, setWordStart] = useState(0);

  const output = useSimStore((s) => s.output);
  const finishRun = useSimStore((s) => s.completeScenarioRun);

  const intentByWord = useMemo(() => words.map(buildIntentForKoreanWord), [words]);

  // If the underlying output buffer shrinks (simStore.reset cleared it), our
  // wordStart pointer is stale — slice would return empty and the user's new
  // input wouldn't reach verifyInput. Snap wordStart back to 0 so the next
  // keystroke shows up.
  useEffect(() => {
    if (output.length < wordStart) setWordStart(0);
  }, [output.length, wordStart]);

  // Slice events from this word's start onwards.
  const wordEvents = useMemo(
    () => output.slice(wordStart),
    [output, wordStart],
  );

  // Run the IME (or English text) on just this word's events.
  const verifyInput = useMemo(
    () => hidToVerifyInput(scenario.category, wordEvents),
    [scenario.category, wordEvents],
  );

  const currentWord = idx < words.length ? words[idx]! : "";
  const verification = useMemo(
    () =>
      currentWord
        ? verifyAgainstPrompt(currentWord, verifyInput.committed + verifyInput.preedit)
        : null,
    [currentWord, verifyInput.committed, verifyInput.preedit],
  );

  // Auto-advance when the current word is fully + correctly covered.
  useEffect(() => {
    if (!verification) return;
    if (idx >= words.length) return;
    if (!verification.isComplete) return;

    if (idx + 1 < words.length) {
      // Move on; remember the new starting point in output[].
      setWordStart(output.length);
      setIdx(idx + 1);
    } else {
      // Final word complete → submit run + freeze.
      finishRun(intentByWord.flat());
      setIdx(words.length);
    }
  }, [verification, idx, words.length, output.length, finishRun]);

  if (words.length === 0) return null;
  const completed = words.slice(0, idx);
  const isFinished = idx >= words.length;

  function skip() {
    if (idx + 1 < words.length) {
      setWordStart(output.length);
      setIdx(idx + 1);
    }
  }
  function abort() {
    finishRun(intentByWord.slice(0, idx + 1).flat());
    setIdx(words.length);
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-400">
        {Math.min(idx + 1, words.length)} / {words.length}
      </div>
      <div className="text-xs text-slate-400">
        진행: {Array.from({ length: words.length }, (_, i) => (i < idx ? "●" : "○")).join("")}
      </div>

      {isFinished ? (
        <div className="text-center text-slate-400 py-4">완료</div>
      ) : (
        <div className="py-4 text-center select-none">
          {/* Top: current word with per-char status. */}
          <div className="text-[44px] font-mono tracking-tight leading-none">
            {verification ? (
              verification.chars.map((c, i) => {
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
            ) : (
              <span>{currentWord}</span>
            )}
          </div>

          {/* Bottom: actual input — committed + preedit. */}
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

      <div className="flex flex-wrap gap-1 text-xs text-emerald-400">
        {completed.map((w, i) => (
          <span key={i}>✓{w}</span>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <button
          onClick={skip}
          disabled={isFinished}
          className="rounded border border-slate-600 px-3 py-1 text-xs hover:bg-slate-800 disabled:opacity-40"
        >
          ⏭ 다음 단어
        </button>
        <button
          onClick={abort}
          disabled={isFinished}
          className="ml-auto rounded border border-slate-600 px-3 py-1 text-xs hover:bg-slate-800 disabled:opacity-40"
        >
          ⏹ 시퀀스 종료
        </button>
      </div>
    </div>
  );
}
