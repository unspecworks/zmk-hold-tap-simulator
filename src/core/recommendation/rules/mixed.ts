import type { Rule } from "../types";
import { statsFromSampler } from "../aggregate";
import { THRESH, clamp, roundTo } from "../thresholds";
import type { AggregatedSignals } from "../types";

const PRIO_MIXED = 0;

function tapMisfireRate(s: AggregatedSignals): number {
  return s.intentSampleCount === 0 ? 0 : s.tapMisfireCount / s.intentSampleCount;
}
function holdMisfireRate(s: AggregatedSignals): number {
  return s.intentSampleCount === 0 ? 0 : s.holdMisfireCount / s.intentSampleCount;
}
function decidedAsTapRate(s: AggregatedSignals): number {
  return s.htDecisionCount === 0 ? 0 : s.htDecidedAsTapCount / s.htDecisionCount;
}
function sameHandOtherKeyRate(s: AggregatedSignals): number {
  const total = s.sameHandOtherKeyCount + s.oppositeHandOtherKeyCount;
  return total === 0 ? 0 : s.sameHandOtherKeyCount / total;
}

// ─── #11 ────────────────────────────────────────────────
export const RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT: Rule = {
  id: "bidirectional-misfire-flavor-pivot",
  parameter: "flavor",
  priority: PRIO_MIXED,
  suppresses: ["flavor"],
  appliesWhen: (s, d) =>
    tapMisfireRate(s) > THRESH.bidirectionalMisfire &&
    holdMisfireRate(s) > THRESH.bidirectionalMisfire &&
    d.flavor !== "balanced",
  computeProposed: () => "balanced",
  reasonTemplate: (s) => {
    const tap = (tapMisfireRate(s) * 100).toFixed(0);
    const hold = (holdMisfireRate(s) * 100).toFixed(0);
    return `tap·hold 양쪽 모두 misfire 비율 ${tap}%·${hold}%. 한쪽으로 치우친 flavor가 두 패턴을 모두 키운 가능성. balanced로 옮기고 term을 분포 중심에 맞추기를 권장.`;
  },
};

// ─── #12 (a) prior-idle component ───────────────────────
const HOME_ROW_GROUP = "home-row-mods-classic-combo";

export const RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE: Rule = {
  id: "home-row-mods-combo-prior-idle",
  parameter: "requirePriorIdleMs",
  groupId: HOME_ROW_GROUP,
  priority: PRIO_MIXED + 10,
  suppresses: ["requirePriorIdleMs"],
  appliesWhen: (s, _d) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return p25 > 0 &&
      p25 < THRESH.fastPriorIdleP25 &&
      sameHandOtherKeyRate(s) > THRESH.sameHandPattern &&
      tapMisfireRate(s) > THRESH.misfireWarn;
  },
  computeProposed: (s) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return clamp(roundTo(p25 + 10, 10), THRESH.priorIdleHomeRowMin, THRESH.priorIdleHomeRowMax);
  },
  reasonTemplate: (s) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    const same = (sameHandOtherKeyRate(s) * 100).toFixed(0);
    return `전형적 home-row mods 어려움 패턴 — 빠른 타이핑(p25 ${p25} ms) + 같은 손 끼어듦(${same}%). 두 옵션을 같이 켜야 misfire가 안정적으로 줄어듭니다.`;
  },
};

// ─── #12 (b) positional component ───────────────────────
export const RULE_HOME_ROW_MODS_CLASSIC_COMBO_POSITIONAL: Rule = {
  id: "home-row-mods-combo-positional",
  parameter: "holdTriggerKeyPositions",
  groupId: HOME_ROW_GROUP,
  priority: PRIO_MIXED + 10,
  suppresses: ["holdTriggerKeyPositions"],
  appliesWhen: (s, d) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return p25 > 0 &&
      p25 < THRESH.fastPriorIdleP25 &&
      sameHandOtherKeyRate(s) > THRESH.sameHandPattern &&
      tapMisfireRate(s) > THRESH.misfireWarn &&
      d.holdTriggerKeyPositions.length === 0;
  },
  computeProposed: () => "OPPOSITE_HAND_POSITIONS",
  reasonTemplate: () => "전형적 home-row mods 어려움 패턴 — 두 옵션을 같이 켜야 misfire가 안정적으로 줄어듭니다.",
};

// ─── #13 (a) term component ─────────────────────────────
const FAST_FINGERS_GROUP = "fast-fingers-short-hold";

export const RULE_FAST_FINGERS_TERM: Rule = {
  id: "fast-fingers-term",
  parameter: "tappingTermMs",
  groupId: FAST_FINGERS_GROUP,
  priority: PRIO_MIXED + 20,
  suppresses: ["tappingTermMs"],
  appliesWhen: (s) =>
    statsFromSampler(s.holdDuration).p50 > 0 &&
    statsFromSampler(s.holdDuration).p50 < THRESH.holdShortP50 &&
    holdMisfireRate(s) > THRESH.misfireWarn,
  computeProposed: (s) => {
    const p50 = statsFromSampler(s.holdDuration).p50;
    return clamp(roundTo(p50 - 10, 10), THRESH.termFastShortMin, THRESH.termFastShortMax);
  },
  reasonTemplate: (s, _d, p) => {
    const p50 = statsFromSampler(s.holdDuration).p50;
    return `사용자의 hold 의도가 짧음(p50 ${p50} ms). term을 ${p as number} ms로 낮추되 retro-tap도 켜서 시간 부족 케이스를 hold로 수습.`;
  },
};

// ─── #13 (b) retro-tap component ────────────────────────
export const RULE_FAST_FINGERS_RETRO_TAP: Rule = {
  id: "fast-fingers-retro-tap",
  parameter: "retroTap",
  groupId: FAST_FINGERS_GROUP,
  priority: PRIO_MIXED + 20,
  suppresses: ["retroTap"],
  appliesWhen: (s, d) =>
    statsFromSampler(s.holdDuration).p50 > 0 &&
    statsFromSampler(s.holdDuration).p50 < THRESH.holdShortP50 &&
    holdMisfireRate(s) > THRESH.misfireWarn &&
    !d.retroTap,
  computeProposed: () => true,
  reasonTemplate: () => "사용자 hold 의도가 짧음 — retro-tap 동시 활성으로 '시간 부족 + 다른 키 없음' 케이스를 hold로 수습.",
};

// ─── #14 ────────────────────────────────────────────────
export const RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY: Rule = {
  id: "quick-tap-vs-prior-idle-clarify",
  parameter: "requirePriorIdleMs",
  priority: PRIO_MIXED + 30,
  suppresses: ["requirePriorIdleMs"],
  appliesWhen: (s, d) =>
    tapMisfireRate(s) > THRESH.misfireWarn &&
    d.quickTapMs === -1 &&
    d.requirePriorIdleMs === -1 &&
    statsFromSampler(s.htAfterSamePositionTap).p50 > THRESH.quickTapPatternP50 &&
    statsFromSampler(s.priorIdleGap).p25 > 0 &&
    statsFromSampler(s.priorIdleGap).p25 < THRESH.fastPriorIdleP25,
  computeProposed: (s) => {
    const p25 = statsFromSampler(s.priorIdleGap).p25;
    return clamp(roundTo(p25 + 10, 10), THRESH.priorIdleClampMin, THRESH.priorIdleClampMax);
  },
  reasonTemplate: (_s, _d, p) =>
    `두 옵션의 차이: quick-tap-ms는 '같은 HT 다시 누름'에, require-prior-idle-ms는 '아무 키 직후 HT'에 작동. 측정상 후자 패턴이 강하므로 require-prior-idle만 ${p as number} ms로 권장.`,
};

// ─── #15 ────────────────────────────────────────────────
export const RULE_DECISION_STUCK: Rule = {
  id: "decision-stuck-on-tap-or-hold",
  parameter: "flavor",
  priority: PRIO_MIXED + 40,
  suppresses: ["flavor"],
  appliesWhen: (s) =>
    s.htDecisionCount >= 5 &&
    (decidedAsTapRate(s) > THRESH.oneSidedDecisionHigh || decidedAsTapRate(s) < THRESH.oneSidedDecisionLow),
  computeProposed: (s) => (decidedAsTapRate(s) > THRESH.oneSidedDecisionHigh ? "hold-preferred" : "tap-preferred"),
  reasonTemplate: (s) => {
    const rate = (decidedAsTapRate(s) * 100).toFixed(0);
    return `결정의 ${rate}%가 한쪽으로 쏠림. 의도와 다른 쏠림이라면 반대 flavor가, 의도대로라면 현재 설정 유지가 적절. 신중히 판단 필요.`;
  },
};
