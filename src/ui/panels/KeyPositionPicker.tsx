import * as Dialog from "@radix-ui/react-dialog";
import { useMemo, useRef, useState } from "react";
import type { KeyboardLayout } from "@/core/types";
import { Button } from "@/ui/components/Button";
import {
  classifySides,
  rectIntersectsKey,
  type Rect,
} from "./keyPositionPicker.helpers";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  layout: KeyboardLayout;
  selected: number[];
  onSave(next: number[]): void;
};

const UNIT_PX = 44;
const GAP_PX = 4;

export function KeyPositionPicker({
  open,
  onOpenChange,
  layout,
  selected,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<Set<number>>(new Set(selected));
  const [mode, setMode] = useState<"add" | "remove">("add");

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<{
    start: { x: number; y: number };
    cur: { x: number; y: number };
  } | null>(null);

  const positions = layout.positions;
  const sides = useMemo(() => classifySides(positions), [positions]);

  const maxX = Math.max(...positions.map((p) => p.x + p.width));
  const maxY = Math.max(...positions.map((p) => p.y + p.height));
  const canvasW = maxX * UNIT_PX - GAP_PX;
  const canvasH = maxY * UNIT_PX - GAP_PX;

  function reset(toSelected: number[] = selected) {
    setDraft(new Set(toSelected));
  }

  function toggleOne(idx: number) {
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function applyRect(rect: Rect) {
    setDraft((prev) => {
      const next = new Set(prev);
      for (const k of positions) {
        if (rectIntersectsKey(rect, k, UNIT_PX, GAP_PX)) {
          if (mode === "add") next.add(k.index);
          else next.delete(k.index);
        }
      }
      return next;
    });
  }

  function localCoords(e: React.MouseEvent): { x: number; y: number } {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function rectFromDrag(): Rect | null {
    if (!drag) return null;
    const { start, cur } = drag;
    return {
      x: Math.min(start.x, cur.x),
      y: Math.min(start.y, cur.y),
      w: Math.abs(start.x - cur.x),
      h: Math.abs(start.y - cur.y),
    };
  }

  function selectLeft()  { setDraft((p) => new Set([...p, ...sides.left]));  }
  function selectRight() { setDraft((p) => new Set([...p, ...sides.right])); }
  function clearAll()    { setDraft(new Set()); }

  function handleSave() {
    const list = positions
      .map((p) => p.index)
      .filter((i) => draft.has(i));
    onSave(list);
    onOpenChange(false);
  }

  function handleOpenChange(next: boolean) {
    if (next) reset();
    onOpenChange(next);
  }

  const dragRect = rectFromDrag();

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 z-50" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 bg-zinc-950 border border-white/10 rounded-lg shadow-2xl p-5 max-w-[95vw] max-h-[90vh] overflow-auto"
        >
          <div className="flex items-baseline justify-between mb-3">
            <Dialog.Title className="text-sm text-zinc-200">
              Select hold-trigger key positions
            </Dialog.Title>
            <span className="text-[11px] font-mono text-zinc-500">
              {draft.size} selected
            </span>
          </div>

          <div className="flex items-center gap-3 mb-3">
            <span className="text-[11px] uppercase tracking-wider text-zinc-500">Drag mode</span>
            <button
              onClick={() => setMode("add")}
              className={`text-[11px] px-2 py-0.5 rounded ${
                mode === "add" ? "bg-blue-500/30 text-blue-200" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Add
            </button>
            <button
              onClick={() => setMode("remove")}
              className={`text-[11px] px-2 py-0.5 rounded ${
                mode === "remove" ? "bg-rose-500/30 text-rose-200" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Remove
            </button>
            <span className="flex-1" />
            <button onClick={selectLeft}  className="text-[11px] text-zinc-400 hover:text-blue-300">Select left side</button>
            <button onClick={selectRight} className="text-[11px] text-zinc-400 hover:text-blue-300">Select right side</button>
            <button onClick={clearAll}    className="text-[11px] text-zinc-400 hover:text-rose-300">Clear all</button>
          </div>

          <div
            ref={canvasRef}
            className="relative inline-block select-none"
            style={{ width: `${canvasW}px`, height: `${canvasH}px` }}
            onMouseDown={(e) => {
              if (e.target !== e.currentTarget) return;
              const p = localCoords(e);
              setDrag({ start: p, cur: p });
            }}
            onMouseMove={(e) => {
              if (!drag) return;
              setDrag({ start: drag.start, cur: localCoords(e) });
            }}
            onMouseUp={() => {
              const r = rectFromDrag();
              if (r && (r.w > 2 || r.h > 2)) applyRect(r);
              setDrag(null);
            }}
            onMouseLeave={() => setDrag(null)}
          >
            {positions.map((k) => {
              const isSelected = draft.has(k.index);
              return (
                <button
                  key={k.index}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOne(k.index);
                  }}
                  title={`pos ${k.index} · ${k.legendQwerty}`}
                  className={`absolute flex flex-col items-center justify-center rounded text-[11px] font-mono transition-colors ${
                    isSelected
                      ? "bg-blue-500/30 ring-1 ring-blue-400/60 text-blue-100"
                      : "bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08]"
                  }`}
                  style={{
                    left: `${k.x * UNIT_PX}px`,
                    top: `${k.y * UNIT_PX}px`,
                    width: `${k.width * UNIT_PX - GAP_PX}px`,
                    height: `${k.height * UNIT_PX - GAP_PX}px`,
                  }}
                >
                  <span className="leading-none">{k.legendQwerty}</span>
                  <span className="leading-none mt-0.5 opacity-50 text-[9px]">{k.index}</span>
                </button>
              );
            })}
            {dragRect ? (
              <div
                className="absolute border border-blue-400/70 bg-blue-400/10 pointer-events-none"
                style={{
                  left: `${dragRect.x}px`,
                  top: `${dragRect.y}px`,
                  width: `${dragRect.w}px`,
                  height: `${dragRect.h}px`,
                }}
              />
            ) : null}
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
