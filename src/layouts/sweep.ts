import type { KeyboardLayout, KeyPosition } from "@/core/types";
import type { ErgoLayoutMeta } from "./corne";

const ROW_LEGENDS: { left: string[]; right: string[] }[] = [
  { left: ["Q", "W", "E", "R", "T"], right: ["Y", "U", "I", "O", "P"] },
  { left: ["A", "S", "D", "F", "G"], right: ["H", "J", "K", "L", ";"] },
  { left: ["Z", "X", "C", "V", "B"], right: ["N", "M", ",", ".", "/"] },
];

const ROW_CODES: { left: string[]; right: string[] }[] = [
  { left: ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT"], right: ["KeyY", "KeyU", "KeyI", "KeyO", "KeyP"] },
  { left: ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG"], right: ["KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon"] },
  { left: ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB"], right: ["KeyN", "KeyM", "Comma", "Period", "Slash"] },
];

const STAGGER_LEFT = [0.25, 0, -0.25, 0, 0.25];
const STAGGER_RIGHT = [0.25, 0, -0.25, 0, 0.25];

const SPLIT_GAP = 1;
const LEFT_X = (col: number) => col;
const RIGHT_X = (col: number) => 5 + SPLIT_GAP + col;

const THUMB_DEFS: { x: number; y: number; legend: string; code: string }[] = [
  { x: 3.5, y: 3.6, legend: "Alt", code: "AltLeft" },
  { x: 4.5, y: 3.8, legend: "Spc", code: "Space" },
  { x: 6.5, y: 3.8, legend: "Bsp", code: "Backspace" },
  { x: 7.5, y: 3.6, legend: "Alt", code: "AltRight" },
];

function buildPositions(): KeyPosition[] {
  const positions: KeyPosition[] = [];
  let index = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      positions.push({
        index: index++,
        x: LEFT_X(col),
        y: row + STAGGER_LEFT[col]!,
        width: 1, height: 1,
        legendQwerty: ROW_LEGENDS[row]!.left[col]!,
        eventCode: ROW_CODES[row]!.left[col]!,
      });
    }
    for (let col = 0; col < 5; col++) {
      positions.push({
        index: index++,
        x: RIGHT_X(col),
        y: row + STAGGER_RIGHT[col]!,
        width: 1, height: 1,
        legendQwerty: ROW_LEGENDS[row]!.right[col]!,
        eventCode: ROW_CODES[row]!.right[col]!,
      });
    }
  }
  for (const t of THUMB_DEFS) {
    positions.push({
      index: index++,
      x: t.x, y: t.y,
      width: 1, height: 1,
      legendQwerty: t.legend, eventCode: t.code,
    });
  }
  return positions;
}

export const SWEEP: KeyboardLayout = {
  id: "sweep-34",
  displayName: "Sweep 3×5+2",
  positions: buildPositions(),
};

export const SWEEP_META: ErgoLayoutMeta = {
  alphasInner30: Array.from({ length: 30 }, (_, i) => i),
  outerLeft: [],
  outerRight: [],
  homeRow: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
  thumbs: [30, 31, 32, 33],
};
