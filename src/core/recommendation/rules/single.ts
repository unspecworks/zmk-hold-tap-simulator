import type { KeyboardLayout } from "@/core/types";
import type { AggregatedSignals, Rule } from "../types";
import { statsFromSampler } from "../aggregate";
import { THRESH, clamp, roundTo } from "../thresholds";

const PRIO = 100;

function tapMisfireRate(s: AggregatedSignals): number {
  return s.intentSampleCount === 0 ? 0 : s.tapMisfireCount / s.intentSampleCount;
}
function holdMisfireRate(s: AggregatedSignals): number {
  return s.intentSampleCount === 0 ? 0 : s.holdMisfireCount / s.intentSampleCount;
}
function sameHandOtherKeyRate(s: AggregatedSignals): number {
  const total = s.sameHandOtherKeyCount + s.oppositeHandOtherKeyCount;
  return total === 0 ? 0 : s.sameHandOtherKeyCount / total;
}

// ─── #1 ────────────────────────────────────────────────────
export const RULE_TAP_MISFIRE_RAISE_TERM: Rule = {
  id: "tap-misfire-raise-term",
  parameter: "tappingTermMs",
  priority: PRIO,
  appliesWhen: (s) => tapMisfireRate(s) > THRESH.misfireWarn,
  computeProposed: (s, d) => {
    const stats = statsFromSampler(s.holdDuration);
    const target = Math.max(stats.p95 + 20, d.tappingTermMs + 30);
    return clamp(roundTo(target, 10), THRESH.termFloor, THRESH.termCeiling);
  },
  reasonTemplate: (s, _d, p) => {
    const rate = (tapMisfireRate(s) * 100).toFixed(0);
    const stats = statsFromSampler(s.holdDuration);
    return `tap 의도가 hold로 잘못 결정된 비율 ${rate}%. hold 평균 지속 ${Math.round(stats.mean)} ms 기준 ${p as number} ms 권장.`;
  },
};

// ─── #2 ────────────────────────────────────────────────────
export const RULE_HOLD_MISFIRE_LOWER_TERM: Rule = {
  id: "hold-misfire-lower-term",
  parameter: "tappingTermMs",
  priority: PRIO,
  appliesWhen: (s) => holdMisfireRate(s) > THRESH.misfireWarn && tapMisfireRate(s) < 0.05,
  computeProposed: (s, d) => {
    const stats = statsFromSampler(s.holdDuration);
    const target = Math.min(stats.p25 - 10, d.tappingTermMs - 30);
    return clamp(roundTo(target, 10), THRESH.termFloor, THRESH.termCeiling);
  },
  reasonTemplate: (s, _d, p) => {
    const rate = (holdMisfireRate(s) * 100).toFixed(0);
    const stats = statsFromSampler(s.holdDuration);
    return `hold 의도가 tap이 된 비율 ${rate}%. p25 hold 지속 ${stats.p25} ms이므로 ${p as number} ms 권장.`;
  },
};

// ─── #3 ────────────────────────────────────────────────────
export const RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP: Rule = {
  id: "hold-misfire-enable-retro-tap",
  parameter: "retroTap",
  priority: PRIO,
  appliesWhen: (s, d) => holdMisfireRate(s) > THRESH.misfireCrit && d.retroTap === false,
  computeProposed: () => true,
  reasonTemplate: (s) => {
    const n = s.holdMisfireCount;
    return `hold 의도였으나 시간 부족으로 tap이 된 사례 ${n}건. retro-tap을 켜면 다른 키 입력 없이 누르고만 있어도 release 시 hold로 처리됩니다.`;
  },
};

// ─── #4 ────────────────────────────────────────────────────
export const RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE: Rule = {
  id: "tap-misfire-enable-prior-idle",
  parameter: "requirePriorIdleMs",
  priority: PRIO,
  appliesWhen: (s, d) =>
    tapMisfireRate(s) > THRESH.misfireWarn &&
    statsFromSampler(s.priorIdleGap).p25 > 0 &&
    statsFromSampler(s.priorIdleGap).p25 < THRESH.fastPriorIdleP25 &&
    d.requirePriorIdleMs === -1,
  computeProposed: (s) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return clamp(roundTo(p25 + 10, 10), THRESH.priorIdleClampMin, THRESH.priorIdleClampMax);
  },
  reasonTemplate: (s, _d, p) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return `직전 키 누름 ${p25} ms 이내 HT 시 misfire. require-prior-idle을 ${p as number} ms로 켜면 빠른 타이핑 중 모디파이어 오발화 방지.`;
  },
};

// ─── #5 ────────────────────────────────────────────────────
export function oppositeHandPositionsForLayout(layout: KeyboardLayout, htHand: "L" | "R"): number[] {
  return layout.positions
    .filter((p) => (p.x < 6 ? "L" : "R") !== htHand)
    .map((p) => p.index);
}

export const RULE_SAME_HAND_POSITIONAL: Rule = {
  id: "same-hand-positional",
  parameter: "holdTriggerKeyPositions",
  priority: PRIO,
  appliesWhen: (s, d) =>
    sameHandOtherKeyRate(s) > THRESH.sameHandPattern &&
    d.holdTriggerKeyPositions.length === 0,
  computeProposed: () => "OPPOSITE_HAND_POSITIONS",
  reasonTemplate: (s) => {
    const rate = (sameHandOtherKeyRate(s) * 100).toFixed(0);
    return `HT 누름 중 같은 손 키 끼어듦 ${rate}%. 반대 손 위치만 trigger로 등록하여 같은 손 끼어듦에 hold가 발화하지 않게.`;
  },
};

// ─── #6 ────────────────────────────────────────────────────
export const RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE: Rule = {
  id: "flavor-balanced-on-tap-misfire",
  parameter: "flavor",
  priority: PRIO,
  appliesWhen: (s, d) => tapMisfireRate(s) > THRESH.misfireCrit && d.flavor === "hold-preferred",
  computeProposed: () => "balanced",
  reasonTemplate: (s) => {
    const rate = (tapMisfireRate(s) * 100).toFixed(0);
    return `hold-preferred에서 tap misfire ${rate}%. balanced로 바꾸면 다른 키 release 시점까지 결정을 미뤄 misfire 감소 가능.`;
  },
};

// ─── #7 ────────────────────────────────────────────────────
export const RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE: Rule = {
  id: "flavor-tap-preferred-on-hold-misfire",
  parameter: "flavor",
  priority: PRIO,
  appliesWhen: (s, d) => holdMisfireRate(s) > THRESH.misfireCrit && d.flavor === "balanced",
  computeProposed: () => "hold-preferred",
  reasonTemplate: (s) => {
    const rate = (holdMisfireRate(s) * 100).toFixed(0);
    return `balanced에서 hold misfire ${rate}%. hold-preferred로 바꾸면 같은 손 끼어듦에서도 hold 결정.`;
  },
};

// ─── #8 ────────────────────────────────────────────────────
export const RULE_QUICK_TAP_AFTER_TAP_BURST: Rule = {
  id: "quick-tap-after-tap-burst",
  parameter: "quickTapMs",
  priority: PRIO,
  appliesWhen: (s, d) => {
    const stats = statsFromSampler(s.htAfterSamePositionTap);
    return stats.n > 0 && stats.p50 < THRESH.quickTapPatternP50 && d.quickTapMs === -1;
  },
  computeProposed: (s) => {
    const p95 = statsFromSampler(s.htAfterSamePositionTap).p95;
    return clamp(roundTo(p95 + 10, 10), THRESH.quickTapClampMin, THRESH.quickTapClampMax);
  },
  reasonTemplate: (_s, _d, p) =>
    `같은 HT 키를 tap 후 빠르게 다시 누르는 패턴(백스페이스 연타 등). quick-tap-ms를 ${p as number} ms로 켜면 두 번째 누름이 즉시 tap.`,
};

// ─── #9 ────────────────────────────────────────────────────
export const RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD: Rule = {
  id: "hold-while-undecided-marathon-hold",
  parameter: "holdWhileUndecided",
  priority: PRIO,
  appliesWhen: (s, d) => statsFromSampler(s.holdDuration).p50 > THRESH.holdMarathonP50 && !d.holdWhileUndecided,
  computeProposed: () => true,
  reasonTemplate: (s) => {
    const p50 = statsFromSampler(s.holdDuration).p50;
    return `hold 평균 지속 ${p50} ms. hold-while-undecided를 켜면 결정 전부터 hold가 즉시 작동해 마우스 동시 사용 등이 즉각 반응.`;
  },
};

// ─── #10 ───────────────────────────────────────────────────
export const RULE_TERM_FITS_DISTRIBUTION: Rule = {
  id: "term-fits-distribution",
  parameter: "tappingTermMs",
  priority: PRIO + 10, // lower than the misfire raise/lower rules
  appliesWhen: (s, d) => {
    if (tapMisfireRate(s) > THRESH.misfireWarn || holdMisfireRate(s) > THRESH.misfireWarn) return false;
    const stats = statsFromSampler(s.holdDuration);
    if (stats.n < 3) return false;
    return d.tappingTermMs < stats.p25 || d.tappingTermMs > stats.p95 + 80;
  },
  computeProposed: (s) => {
    const stats = statsFromSampler(s.holdDuration);
    return clamp(roundTo((stats.p50 + stats.p95) / 2, 10), 180, 320);
  },
  reasonTemplate: (s, _d, p) => {
    const stats = statsFromSampler(s.holdDuration);
    return `오발화는 적지만 현재 term이 hold 지속 분포(p25=${stats.p25}, p95=${stats.p95})에서 벗어남. ${p as number} ms로 맞추는 게 분포 중심에 가깝습니다.`;
  },
};
