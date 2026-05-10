import type { Jamo, Keyboard, IcResult, Preedit } from "./types";
import { classifyJamo, composeSyllable } from "./jamo";

type Tables = {
  keyboard: Keyboard;
  combineJung: Map<string, Jamo>;
  combineJong: Map<string, Jamo>;
  decomposeJong: Map<Jamo, [Jamo, Jamo]>;
};

type HistoryEntry =
  | { kind: "set-cho"; prev: Jamo | null }
  | { kind: "set-jung"; prev: Jamo | null }
  | { kind: "set-jong"; prev: Jamo | null }
  | { kind: "combine-jung"; prev: Jamo }
  | { kind: "combine-jong"; prev: Jamo };

function renderPreedit(p: Preedit): string {
  if (p.cho && p.jung) {
    const s = composeSyllable(p.cho, p.jung, p.jong);
    if (s) return s;
  }
  let out = "";
  if (p.cho) out += p.cho;
  if (p.jung) out += p.jung;
  if (p.jong) out += p.jong;
  return out;
}

export class HangulIC {
  private preedit: Preedit = { cho: null, jung: null, jong: null };
  private history: HistoryEntry[] = [];

  constructor(private tables: Tables) {}

  reset(): void {
    this.preedit = { cho: null, jung: null, jong: null };
    this.history = [];
  }

  getPreedit(): string {
    return renderPreedit(this.preedit);
  }

  flush(): string {
    const out = renderPreedit(this.preedit);
    this.preedit = { cho: null, jung: null, jong: null };
    this.history = [];
    return out;
  }

  process(input: { keycode: string; shift: boolean }): IcResult {
    const mapping = this.tables.keyboard.table.get(input.keycode);
    if (!mapping) {
      const flushed = this.flush();
      return { consumed: false, commit: flushed + input.keycode };
    }
    const jamo = input.shift && mapping.shift ? mapping.shift : mapping.plain;
    return this.processJamo(jamo);
  }

  backspace(): boolean {
    const last = this.history.pop();
    if (!last) return false;
    switch (last.kind) {
      case "set-cho":
        this.preedit.cho = last.prev;
        break;
      case "set-jung":
        this.preedit.jung = last.prev;
        break;
      case "set-jong":
        this.preedit.jong = last.prev;
        break;
      case "combine-jung":
        this.preedit.jung = last.prev;
        break;
      case "combine-jong":
        this.preedit.jong = last.prev;
        break;
    }
    return true;
  }

  // ─── Internals ─────────────────────────────────────────────────────

  private processJamo(jamo: Jamo): IcResult {
    const roles = classifyJamo(jamo);
    if (roles.has("jung")) return this.processVowel(jamo);
    if (roles.has("cho") || roles.has("jong")) return this.processConsonant(jamo);
    return { consumed: false, commit: "" };
  }

  private processVowel(jamo: Jamo): IcResult {
    const p = this.preedit;
    let commit = "";

    if (p.cho === null && p.jung === null && p.jong === null) {
      this.history.push({ kind: "set-jung", prev: null });
      p.jung = jamo;
      return { consumed: true, commit: "" };
    }

    if (p.cho !== null && p.jung === null) {
      this.history.push({ kind: "set-jung", prev: null });
      p.jung = jamo;
      return { consumed: true, commit: "" };
    }

    if (p.jung !== null && p.jong === null) {
      const combined = this.tables.combineJung.get(`${p.jung}|${jamo}`);
      if (combined) {
        this.history.push({ kind: "combine-jung", prev: p.jung });
        p.jung = combined;
        return { consumed: true, commit: "" };
      }
      commit += renderPreedit(p);
      this.preedit = { cho: null, jung: jamo, jong: null };
      this.history = [{ kind: "set-jung", prev: null }];
      return { consumed: true, commit };
    }

    if (p.jong !== null) {
      const decomp = this.tables.decomposeJong.get(p.jong);
      if (decomp) {
        const [keep, move] = decomp;
        const leftover: Preedit = { cho: p.cho, jung: p.jung, jong: keep };
        commit += renderPreedit(leftover);
        this.preedit = { cho: move, jung: jamo, jong: null };
        this.history = [
          { kind: "set-cho", prev: null },
          { kind: "set-jung", prev: null },
        ];
        return { consumed: true, commit };
      }
      const move = p.jong;
      const leftover: Preedit = { cho: p.cho, jung: p.jung, jong: null };
      commit += renderPreedit(leftover);
      this.preedit = { cho: move, jung: jamo, jong: null };
      this.history = [
        { kind: "set-cho", prev: null },
        { kind: "set-jung", prev: null },
      ];
      return { consumed: true, commit };
    }

    return { consumed: true, commit };
  }

  private processConsonant(jamo: Jamo): IcResult {
    const p = this.preedit;
    const roles = classifyJamo(jamo);

    if (p.cho === null && p.jung === null && p.jong === null) {
      if (!roles.has("cho")) {
        return { consumed: true, commit: jamo };
      }
      this.history.push({ kind: "set-cho", prev: null });
      p.cho = jamo;
      return { consumed: true, commit: "" };
    }

    if (p.cho !== null && p.jung === null) {
      const commit = renderPreedit(p);
      this.preedit = { cho: roles.has("cho") ? jamo : null, jung: null, jong: null };
      this.history = roles.has("cho") ? [{ kind: "set-cho", prev: null }] : [];
      return { consumed: true, commit };
    }

    if (p.cho !== null && p.jung !== null && p.jong === null) {
      if (roles.has("jong")) {
        this.history.push({ kind: "set-jong", prev: null });
        p.jong = jamo;
        return { consumed: true, commit: "" };
      }
      const commit = renderPreedit(p);
      this.preedit = { cho: roles.has("cho") ? jamo : null, jung: null, jong: null };
      this.history = roles.has("cho") ? [{ kind: "set-cho", prev: null }] : [];
      return { consumed: true, commit };
    }

    if (p.jong !== null) {
      const combined = this.tables.combineJong.get(`${p.jong}|${jamo}`);
      if (combined) {
        this.history.push({ kind: "combine-jong", prev: p.jong });
        p.jong = combined;
        return { consumed: true, commit: "" };
      }
      const commit = renderPreedit(p);
      this.preedit = { cho: roles.has("cho") ? jamo : null, jung: null, jong: null };
      this.history = roles.has("cho") ? [{ kind: "set-cho", prev: null }] : [];
      return { consumed: true, commit };
    }

    return { consumed: true, commit: "" };
  }
}
