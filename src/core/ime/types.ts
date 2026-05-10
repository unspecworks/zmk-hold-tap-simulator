// All exported as types only — no runtime values.

/**
 * A single Hangul jamo expressed as its compatibility-jamo Unicode character
 * (U+3131..U+318E). We use compatibility jamo throughout because they're the
 * "shape" form humans recognise; conversion to choseong/jungseong/jongseong
 * codepoints happens only inside `composeSyllable` in jamo.ts.
 */
export type Jamo = string;

/**
 * The role a jamo may take in a syllable. Some jamo can play multiple roles
 * (e.g. ㄴ can be cho or jong) — `classifyJamo` returns the set of roles.
 */
export type JamoRole = "cho" | "jung" | "jong";

/**
 * One key on the physical keyboard mapped to one or more jamos.
 * `plain` is the unshifted symbol; `shift` is what arrives with Shift held
 * (used for ㄲ, ㅒ, etc. in 두벌식).
 */
export type KeyMapping = {
  plain: Jamo;
  shift?: Jamo;
};

/**
 * A keyboard layout. The string keys are HID keycodes (e.g. "Q", "SEMI") —
 * matching the keycode the simulator's HID stream produces.
 */
export type Keyboard = {
  id: string;
  name: string;
  table: Map<string, KeyMapping>;
};

/**
 * The composing-syllable buffer. At most one of each role lives here.
 * `null` slots mean "not yet entered". Compound jung/jong are stored as the
 * single combined jamo (e.g. ㅘ as one Jamo, not [ㅗ, ㅏ]).
 */
export type Preedit = {
  cho: Jamo | null;
  jung: Jamo | null;
  jong: Jamo | null;
};

/**
 * Result of one IC.process() call. `commit` is text that just left the
 * preedit (got committed to the output). Empty string means nothing committed
 * this call — the input was absorbed into preedit, or rejected.
 */
export type IcResult = {
  consumed: boolean;
  commit: string;
};
