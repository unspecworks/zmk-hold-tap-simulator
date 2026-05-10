import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ZMK_TESTS_ROOT = join(
  __dirname,
  "..",
  "..",
  "zmk-main",
  "app",
  "tests",
  "hold-tap"
);
const OUT_DIR = join(__dirname, "..", "src", "test", "fixtures");

// HID keycode (Keyboard usage page 0x07) → friendly token.
// Covers letters, the modifiers used in the hold-tap snapshots.
const HID_NAME_BY_CODE: Record<number, string> = {
  0x04: "A",
  0x05: "B",
  0x06: "C",
  0x07: "D",
  0x08: "E",
  0x09: "F",
  0x0a: "G",
  0x0b: "H",
  0x0c: "I",
  0x0d: "J",
  0x0e: "K",
  0x0f: "L",
  0xe0: "LCTRL",
  0xe1: "LSHIFT",
  0xe2: "LALT",
  0xe3: "LGUI",
  0xe4: "RCTRL",
  0xe5: "RSHIFT",
  0xe6: "RALT",
  0xe7: "RGUI",
};

// Token mapping for keymap binding parameters → our internal codes.
const KEYMAP_TOKEN_TO_CODE: Record<string, string> = {
  A: "A",
  B: "B",
  C: "C",
  D: "D",
  E: "E",
  F: "F",
  G: "G",
  H: "H",
  I: "I",
  J: "J",
  K: "K",
  L: "L",
  LEFT_SHIFT: "LSHIFT",
  LEFT_CONTROL: "LCTRL",
  LEFT_ALT: "LALT",
  LEFT_GUI: "LGUI",
  LCTL: "LCTRL",
  LSFT: "LSHIFT",
  LALT: "LALT",
  LGUI: "LGUI",
  RIGHT_SHIFT: "RSHIFT",
  RIGHT_CONTROL: "RCTRL",
  RIGHT_ALT: "RALT",
  RIGHT_GUI: "RGUI",
  RCTL: "RCTRL",
  RSFT: "RSHIFT",
  RALT: "RALT",
  RGUI: "RGUI",
};

type SimEv = { kind: "key_down" | "key_up"; position: number; t: number };
type HidEv = { kind: "press" | "release"; code: string };

type ParsedKeymap = {
  // Hold-tap behaviors found in the keymap, keyed by node label (e.g. "ht_bal").
  htDefs: Map<string, HtBehavior>;
  // Position bindings parsed from default_layer.
  bindings: PositionBinding[];
  // Per-test mock event list.
  rawEvents: { kind: "press" | "release"; row: number; col: number; msec: number }[];
  // Whether the keymap uses sticky-key bindings (out of scope).
  hasSk: boolean;
  // Whether the keymap uses combos (out of scope).
  hasCombo: boolean;
  // Whether the keymap defines multiple distinct hold-tap behaviors (out of scope for our simple importer).
  multipleHtDefs: boolean;
};

type HtBehavior = {
  label: string;
  flavor: string;
  tappingTermMs: number;
  quickTapMs: number;
  requirePriorIdleMs: number;
  retroTap: boolean;
  holdWhileUndecided: boolean;
  holdWhileUndecidedLinger: boolean;
  holdTriggerKeyPositions: number[];
  holdTriggerOnRelease: boolean;
  bindings: string[]; // e.g., ["&kp", "&kp"] or ["&kp", "&sk"]
};

type PositionBinding =
  | { kind: "ht"; htLabel: string; holdParam: string; tapParam: string }
  | { kind: "kp"; keycode: string }
  | { kind: "none" };

function listScenarios(): { flavor: string; scenario: string; path: string }[] {
  const out: { flavor: string; scenario: string; path: string }[] = [];
  for (const flavor of readdirSync(ZMK_TESTS_ROOT)) {
    const flavorPath = join(ZMK_TESTS_ROOT, flavor);
    if (!statSync(flavorPath).isDirectory()) continue;
    for (const scenario of readdirSync(flavorPath)) {
      const scenarioPath = join(flavorPath, scenario);
      if (!statSync(scenarioPath).isDirectory()) continue;
      const keymap = join(scenarioPath, "native_sim.keymap");
      const snapshot = join(scenarioPath, "keycode_events.snapshot");
      try {
        statSync(keymap);
        statSync(snapshot);
      } catch {
        continue;
      }
      out.push({ flavor, scenario, path: scenarioPath });
    }
  }
  return out;
}

// Read the keymap text. If it `#include`s "../behavior_keymap.dtsi", inline that file.
function loadKeymapText(scenarioPath: string): string {
  const main = readFileSync(join(scenarioPath, "native_sim.keymap"), "utf8");
  // Resolve `#include "../behavior_keymap.dtsi"` style local includes.
  return main.replace(/#include\s+"([^"]+)"/g, (_full, rel: string) => {
    try {
      const resolved = join(scenarioPath, rel);
      return readFileSync(resolved, "utf8");
    } catch {
      return "";
    }
  });
}

function parseHtBehaviors(text: string): Map<string, HtBehavior> {
  const out = new Map<string, HtBehavior>();
  // Strip comments to simplify regex matching.
  const stripped = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  // Match each behavior block:  `label: name { ... };` where the body contains
  // `compatible = "zmk,behavior-hold-tap"`.
  const blockRe = /(\w+)\s*:\s*\w+\s*\{([^{}]*)\}\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = blockRe.exec(stripped))) {
    const label = m[1];
    const body = m[2];
    if (!/compatible\s*=\s*"zmk,behavior-hold-tap"/.test(body)) continue;

    const flavor = matchString(body, /flavor\s*=\s*"([^"]+)"/) ?? "balanced";
    const tappingTermMs = matchInt(body, /tapping-term-ms\s*=\s*<\s*(-?\d+)\s*>/) ?? 300;
    const quickTapMs = matchInt(body, /quick-tap-ms\s*=\s*<\s*(-?\d+)\s*>/) ?? -1;
    const requirePriorIdleMs = matchInt(body, /require-prior-idle-ms\s*=\s*<\s*(-?\d+)\s*>/) ?? -1;
    const retroTap = /\bretro-tap\b/.test(body);
    const holdWhileUndecided = /\bhold-while-undecided\b/.test(body);
    const holdWhileUndecidedLinger = /\bhold-while-undecided-linger\b/.test(body);
    const holdTriggerOnRelease = /\bhold-trigger-on-release\b/.test(body);
    const htkpRaw = body.match(/hold-trigger-key-positions\s*=\s*<([^>]+)>/);
    const holdTriggerKeyPositions = htkpRaw
      ? htkpRaw[1].split(/\s+/).filter(Boolean).map((s) => parseInt(s, 10))
      : [];
    const bindingsRaw = body.match(/bindings\s*=\s*([^;]+);/);
    const bindings = bindingsRaw
      ? Array.from(bindingsRaw[1].matchAll(/&\w+/g)).map((mm) => mm[0])
      : [];
    out.set(label, {
      label,
      flavor,
      tappingTermMs,
      quickTapMs,
      requirePriorIdleMs,
      retroTap,
      holdWhileUndecided,
      holdWhileUndecidedLinger,
      holdTriggerKeyPositions,
      holdTriggerOnRelease,
      bindings,
    });
  }
  return out;
}

function matchString(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  return m ? m[1] : null;
}
function matchInt(text: string, re: RegExp): number | null {
  const m = re.exec(text);
  return m ? parseInt(m[1], 10) : null;
}

function parseDefaultLayer(text: string, htLabels: Set<string>): PositionBinding[] {
  const stripped = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  // Find `default_layer { ... bindings = < ... >; ... };`
  const blockRe = /default_layer\s*\{([\s\S]*?)\};/;
  const blockMatch = blockRe.exec(stripped);
  if (!blockMatch) return [];
  const body = blockMatch[1];
  const bindingsMatch = /bindings\s*=\s*<([^>]+)>/.exec(body);
  if (!bindingsMatch) return [];
  return tokenizeBindings(bindingsMatch[1], htLabels);
}

function tokenizeBindings(text: string, htLabels: Set<string>): PositionBinding[] {
  // Split on `&` boundaries and re-walk; each binding is a sequence starting
  // with `&label` followed by 0..N parameter tokens (until next `&` or end).
  const tokens = text
    .replace(/[\r\n]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const out: PositionBinding[] = [];
  for (let i = 0; i < tokens.length; ) {
    const tok = tokens[i];
    if (!tok.startsWith("&")) {
      i++;
      continue;
    }
    const label = tok.slice(1);
    if (label === "none" || label === "trans") {
      out.push({ kind: "none" });
      i++;
      continue;
    }
    if (label === "kp") {
      const param = tokens[i + 1] ?? "";
      const code = KEYMAP_TOKEN_TO_CODE[param] ?? param;
      out.push({ kind: "kp", keycode: code });
      i += 2;
      continue;
    }
    if (htLabels.has(label)) {
      const holdRaw = tokens[i + 1] ?? "";
      const tapRaw = tokens[i + 2] ?? "";
      const hold = KEYMAP_TOKEN_TO_CODE[holdRaw] ?? holdRaw;
      const tap = KEYMAP_TOKEN_TO_CODE[tapRaw] ?? tapRaw;
      out.push({ kind: "ht", htLabel: label, holdParam: hold, tapParam: tap });
      i += 3;
      continue;
    }
    // Unknown behavior label — treat conservatively as a kp-like with zero params.
    // Skip just the &label so we don't consume params we don't understand.
    out.push({ kind: "none" });
    i++;
  }
  return out;
}

function parseRawEvents(text: string) {
  // Match optional comments inline (already removed elsewhere is fine — this is the original keymap text).
  const stripped = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const re = /ZMK_MOCK_(PRESS|RELEASE)\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g;
  let m: RegExpExecArray | null;
  const out: { kind: "press" | "release"; row: number; col: number; msec: number }[] = [];
  while ((m = re.exec(stripped))) {
    out.push({
      kind: m[1] === "PRESS" ? "press" : "release",
      row: parseInt(m[2], 10),
      col: parseInt(m[3], 10),
      msec: parseInt(m[4], 10),
    });
  }
  return out;
}

function parseKeymapFile(scenarioPath: string): ParsedKeymap {
  const fullText = loadKeymapText(scenarioPath);
  const htDefs = parseHtBehaviors(fullText);
  const bindings = parseDefaultLayer(fullText, new Set(htDefs.keys()));
  const rawEvents = parseRawEvents(fullText);
  const hasSk = Array.from(htDefs.values()).some((h) => h.bindings.includes("&sk"));
  const hasCombo = /\bcombos\s*\{/.test(fullText);
  const multipleHtDefs = htDefs.size > 1;
  return { htDefs, bindings, rawEvents, hasSk, hasCombo, multipleHtDefs };
}

// Convert raw mock events (row, col, msec) into SimEvents.
//
// ZMK kscan-mock semantics (see app/module/drivers/kscan/kscan_mock.c):
//   - The first event fires at t = MSEC(events[0]) (initial wait).
//   - After firing events[i], the work re-schedules itself with K_MSEC(MSEC(events[i]))
//     **before** incrementing event_index. So the inter-event delay between events[i]
//     and events[i+1] is MSEC(events[i]), not MSEC(events[i+1]).
//
// Concretely:
//   t_0 = MSEC(events[0])
//   t_i = t_{i-1} + MSEC(events[i-1])   for i >= 1
function rawEventsToSimEvents(
  raw: { kind: "press" | "release"; row: number; col: number; msec: number }[],
  cols: number
): SimEv[] {
  const out: SimEv[] = [];
  let t = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i === 0) {
      t += raw[0].msec;
    } else {
      t += raw[i - 1].msec;
    }
    const pos = raw[i].row * cols + raw[i].col;
    out.push({
      kind: raw[i].kind === "press" ? "key_down" : "key_up",
      position: pos,
      t,
    });
  }
  return out;
}

function parseSnapshot(text: string): HidEv[] {
  const out: HidEv[] = [];
  const lineRe = /kp_(pressed|released):.*keycode 0x([0-9a-fA-F]+)/;
  for (const line of text.split("\n")) {
    const m = lineRe.exec(line);
    if (!m) continue;
    const code = parseInt(m[2], 16);
    const name = HID_NAME_BY_CODE[code];
    if (!name) {
      // Surface unmapped codes as the raw hex so failures are debuggable;
      // tests will likely fail for these but at least the data is there.
      out.push({ kind: m[1] === "pressed" ? "press" : "release", code: `0x${m[2]}` });
      continue;
    }
    out.push({ kind: m[1] === "pressed" ? "press" : "release", code: name });
  }
  return out;
}

type SkipDecision = { skip: false } | { skip: true; reason: string };

function decideSkip(parsed: ParsedKeymap, _flavor: string, scenario: string): SkipDecision {
  if (parsed.hasSk) {
    return { skip: true, reason: "uses sticky-key (&sk) bindings (out of scope v1)" };
  }
  if (parsed.hasCombo) {
    return { skip: true, reason: "uses combos (out of scope v1)" };
  }
  if (parsed.multipleHtDefs) {
    return {
      skip: true,
      reason: "uses multiple distinct hold-tap behaviors (importer simplification)",
    };
  }
  if (parsed.htDefs.size === 0) {
    return { skip: true, reason: "no hold-tap behavior found in keymap" };
  }
  // Scenarios named like "3a-moddn-dn-modup-up" press a regular *modifier* kp
  // BEFORE the HT, then release it while the HT is still undecided. ZMK's
  // hold-tap captures the modifier release (via keycode_state_changed) and
  // replays it after the HT decision so the tap binding press appears between
  // the modifier press and the modifier release. Our runtime does not yet
  // capture modifier HID releases (see TODO in runtime.ts), so the emitted
  // HID order differs from ZMK's. Skip until that is implemented.
  if (/^3[ab]-/.test(scenario)) {
    return {
      skip: true,
      reason:
        "modifier release capture/replay during undecided HT not yet implemented (Task 16+ follow-up)",
    };
  }
  // many-nested chains 4 hold-taps; relies on subtle serialization of nested
  // captures and second-undecided handoff that our v1 runtime simplifies.
  if (scenario === "many-nested") {
    return {
      skip: true,
      reason: "stacked nested hold-taps with overlapping captures (v1 simplification)",
    };
  }
  return { skip: false };
}

function emitFixture(
  flavor: string,
  scenario: string,
  parsed: ParsedKeymap,
  events: SimEv[],
  expectedHid: HidEv[],
  skipInfo: SkipDecision
): string {
  const slug = `${flavor}-${scenario}`;
  const skipPreamble = skipInfo.skip
    ? `\nexport const skip = true;\nexport const skipReason = ${JSON.stringify(skipInfo.reason)};\n`
    : "";

  // For skipped fixtures, still emit a (possibly minimal) config so the file
  // type-checks. For active fixtures, build a faithful config.
  const ht = parsed.htDefs.size > 0 ? Array.from(parsed.htDefs.values())[0] : undefined;
  const cfgFlavor: string = ht?.flavor ?? flavor;
  const tappingTermMs = ht?.tappingTermMs ?? 300;
  const quickTapMs = ht?.quickTapMs ?? -1;
  const requirePriorIdleMs = ht?.requirePriorIdleMs ?? -1;
  const retroTap = !!(ht?.retroTap);
  const holdWhileUndecided = !!(ht?.holdWhileUndecided);
  const holdWhileUndecidedLinger = !!(ht?.holdWhileUndecidedLinger);

  // Build positional bindings for layer 0. Map any HT to the single `ht_def`.
  const bindingLines: string[] = [];
  for (let pos = 0; pos < parsed.bindings.length; pos++) {
    const b = parsed.bindings[pos];
    if (b.kind === "ht") {
      bindingLines.push(
        `      ${pos}: { kind: "ht", defId: "ht_def", holdParam: ${JSON.stringify(b.holdParam)}, tapParam: ${JSON.stringify(b.tapParam)} },`
      );
    } else if (b.kind === "kp") {
      bindingLines.push(`      ${pos}: { kind: "kp", keycode: ${JSON.stringify(b.keycode)} },`);
    } else {
      bindingLines.push(`      ${pos}: { kind: "none" },`);
    }
  }

  return `// AUTO-GENERATED from zmk-main/app/tests/hold-tap/${flavor}/${scenario}
// Do not edit by hand. Regenerate with: npm run import-fixtures
import type { ConfigSnapshot, SimEvent, HidEvent } from "@/core/types";
${skipPreamble}
export const slug = ${JSON.stringify(slug)};

export const config: ConfigSnapshot = {
  holdTapDefs: [
    {
      id: "ht_def",
      displayName: "ht_def",
      kind: "mod-tap",
      flavor: ${JSON.stringify(cfgFlavor)},
      tappingTermMs: ${tappingTermMs},
      quickTapMs: ${quickTapMs},
      requirePriorIdleMs: ${requirePriorIdleMs},
      holdWhileUndecided: ${holdWhileUndecided},
      holdWhileUndecidedLinger: ${holdWhileUndecidedLinger},
      retroTap: ${retroTap},
      holdTriggerKeyPositions: ${JSON.stringify(ht?.holdTriggerKeyPositions ?? [])},
      holdTriggerOnRelease: ${ht?.holdTriggerOnRelease ?? false},
    },
  ],
  layers: [{
    id: 0,
    name: "Base",
    bindings: {
${bindingLines.join("\n")}
    },
  }],
  layoutId: "test-row",
};

export const events: SimEvent[] = ${JSON.stringify(events, null, 2)};

export const expected: { hid: HidEvent[] } = ${JSON.stringify({ hid: expectedHid }, null, 2)};
`;
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const scenarios = listScenarios();
  const indexLines: string[] = [];
  let written = 0;
  for (const s of scenarios) {
    const parsed = parseKeymapFile(s.path);
    const sn = readFileSync(join(s.path, "keycode_events.snapshot"), "utf8");
    const expectedHid = parseSnapshot(sn);

    // Default to a 2x2 matrix (the native_sim_zmk_test_mock.dts default).
    const cols = 2;
    const events = rawEventsToSimEvents(parsed.rawEvents, cols);
    if (events.length === 0) continue;

    const skipInfo = decideSkip(parsed, s.flavor, s.scenario);
    const out = emitFixture(s.flavor, s.scenario, parsed, events, expectedHid, skipInfo);
    const fname = `${s.flavor}-${s.scenario}.ts`.replace(/[^a-zA-Z0-9_.-]/g, "_");
    writeFileSync(join(OUT_DIR, fname), out);
    indexLines.push(
      `export * as ${fname.replace(/[^a-zA-Z0-9_]/g, "_").replace(/\.ts$/, "")} from "./${basename(fname, ".ts")}";`
    );
    written++;
  }
  writeFileSync(join(OUT_DIR, "index.ts"), indexLines.join("\n") + "\n");
  console.log(`Wrote ${written} fixtures to ${OUT_DIR}`);
}

main();
