import type { Binding, KeyboardLayout, KeyPosition } from "@/core/types";

// ANSI 60% layout — every row sums to 15u total width.
// Row 0: ` 1 2 3 4 5 6 7 8 9 0 - = BkSp(2u)        14 keys
// Row 1: Tab(1.5) Q W E R T Y U I O P [ ] \(1.5)   14 keys
// Row 2: Caps(1.75) A S D F G H J K L ; ' Enter(2.25) 13 keys
// Row 3: LSft(2.25) Z X C V B N M , . / RSft(2.75) 12 keys
// Row 4: LCtl(1.25) LWin(1.25) LAlt(1.25) Sp(6.25) RAlt(1.25) RWin(1.25) Menu(1.25) RCtl(1.25) 8 keys

type RowDef = {
  legends: string[];
  codes: string[];
  widths: number[]; // one per key
};

const ROWS: RowDef[] = [
  {
    legends: ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "BkSp"],
    codes: ["Backquote","Digit1","Digit2","Digit3","Digit4","Digit5","Digit6","Digit7","Digit8","Digit9","Digit0","Minus","Equal","Backspace"],
    widths: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  },
  {
    legends: ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
    codes: ["Tab","KeyQ","KeyW","KeyE","KeyR","KeyT","KeyY","KeyU","KeyI","KeyO","KeyP","BracketLeft","BracketRight","Backslash"],
    widths: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  },
  {
    legends: ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter"],
    codes: ["CapsLock","KeyA","KeyS","KeyD","KeyF","KeyG","KeyH","KeyJ","KeyK","KeyL","Semicolon","Quote","Enter"],
    widths: [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  },
  {
    legends: ["LSft", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "RSft"],
    codes: ["ShiftLeft","KeyZ","KeyX","KeyC","KeyV","KeyB","KeyN","KeyM","Comma","Period","Slash","ShiftRight"],
    widths: [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  },
  {
    legends: ["LCtl", "LWin", "LAlt", "Space", "RAlt", "RWin", "Menu", "RCtl"],
    codes: ["ControlLeft","MetaLeft","AltLeft","Space","AltRight","MetaRight","ContextMenu","ControlRight"],
    widths: [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  },
];

function buildPositions(): KeyPosition[] {
  const positions: KeyPosition[] = [];
  let index = 0;
  ROWS.forEach((row, rowIndex) => {
    let x = 0;
    row.legends.forEach((legend, col) => {
      const w = row.widths[col]!;
      positions.push({
        index,
        x,
        y: rowIndex,
        width: w,
        height: 1,
        legendQwerty: legend,
        eventCode: row.codes[col]!,
      });
      x += w;
      index += 1;
    });
  });
  return positions;
}

export const QWERTY60: KeyboardLayout = {
  id: "qwerty-60",
  displayName: "ANSI 60%",
  positions: buildPositions(),
};

// Reverse map: eventCode → position index. Used by useKeyboardCapture.
export const POSITION_BY_EVENT_CODE: Record<string, number> = Object.fromEntries(
  QWERTY60.positions.map((p) => [p.eventCode, p.index])
);

// QWERTY legend → ZMK keycode map (unchanged from before).
export const QWERTY_LEGEND_TO_KEYCODE: Record<string, string> = {
  "`": "GRAVE",
  "1": "N1", "2": "N2", "3": "N3", "4": "N4", "5": "N5",
  "6": "N6", "7": "N7", "8": "N8", "9": "N9", "0": "N0",
  "-": "MINUS",
  "=": "EQUAL",
  BkSp: "BSPC",
  Tab: "TAB",
  Q: "Q", W: "W", E: "E", R: "R", T: "T",
  Y: "Y", U: "U", I: "I", O: "O", P: "P",
  "[": "LBKT",
  "]": "RBKT",
  "\\": "BSLH",
  Caps: "CAPS",
  A: "A", S: "S", D: "D", F: "F", G: "G",
  H: "H", J: "J", K: "K", L: "L",
  ";": "SEMI",
  "'": "SQT",
  Enter: "ENTER",
  LSft: "LSHIFT",
  Z: "Z", X: "X", C: "C", V: "V", B: "B",
  N: "N", M: "M",
  ",": "COMMA",
  ".": "DOT",
  "/": "FSLH",
  RSft: "RSHIFT",
  LCtl: "LCTRL",
  LWin: "LGUI",
  LAlt: "LALT",
  Space: "SPACE",
  RAlt: "RALT",
  RWin: "RGUI",
  Menu: "K_APP",
  RCtl: "RCTRL",
};

export function buildDefaultQwertyBindings(): Record<number, Binding> {
  const out: Record<number, Binding> = {};
  for (const p of QWERTY60.positions) {
    const code = QWERTY_LEGEND_TO_KEYCODE[p.legendQwerty];
    if (code) {
      out[p.index] = { kind: "kp", keycode: code };
    }
  }
  return out;
}
