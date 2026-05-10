import type { Keyboard } from "../types";

/**
 * 두벌식 표준 (KS X 5002). HID keycodes → jamo.
 *
 * Number row, symbol keys, space, etc. are excluded — they pass through
 * untouched and are appended as ASCII to the commit string by the IC.
 */
export const DUBEOLSIK: Keyboard = {
  id: "dubeolsik",
  name: "두벌식 표준",
  table: new Map([
    // Top alpha row: Q W E R T Y U I O P
    ["Q", { plain: "ㅂ", shift: "ㅃ" }],
    ["W", { plain: "ㅈ", shift: "ㅉ" }],
    ["E", { plain: "ㄷ", shift: "ㄸ" }],
    ["R", { plain: "ㄱ", shift: "ㄲ" }],
    ["T", { plain: "ㅅ", shift: "ㅆ" }],
    ["Y", { plain: "ㅛ" }],
    ["U", { plain: "ㅕ" }],
    ["I", { plain: "ㅑ" }],
    ["O", { plain: "ㅐ", shift: "ㅒ" }],
    ["P", { plain: "ㅔ", shift: "ㅖ" }],
    // Home row: A S D F G H J K L
    ["A", { plain: "ㅁ" }],
    ["S", { plain: "ㄴ" }],
    ["D", { plain: "ㅇ" }],
    ["F", { plain: "ㄹ" }],
    ["G", { plain: "ㅎ" }],
    ["H", { plain: "ㅗ" }],
    ["J", { plain: "ㅓ" }],
    ["K", { plain: "ㅏ" }],
    ["L", { plain: "ㅣ" }],
    // Bottom row: Z X C V B N M
    ["Z", { plain: "ㅋ" }],
    ["X", { plain: "ㅌ" }],
    ["C", { plain: "ㅊ" }],
    ["V", { plain: "ㅍ" }],
    ["B", { plain: "ㅠ" }],
    ["N", { plain: "ㅜ" }],
    ["M", { plain: "ㅡ" }],
  ]),
};
