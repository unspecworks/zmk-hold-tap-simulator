import type { AggregatedSignals, Confidence, RecommendationCard, Rule } from "../types";
import type { HoldTapDefinition } from "@/core/types";
import { findDescription } from "../paramDescriptions";
import { THRESH } from "../thresholds";
import {
  RULE_TAP_MISFIRE_RAISE_TERM,
  RULE_HOLD_MISFIRE_LOWER_TERM,
  RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP,
  RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE,
  RULE_SAME_HAND_POSITIONAL,
  RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE,
  RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE,
  RULE_QUICK_TAP_AFTER_TAP_BURST,
  RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD,
  RULE_TERM_FITS_DISTRIBUTION,
} from "./single";
import {
  RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_POSITIONAL,
  RULE_FAST_FINGERS_TERM,
  RULE_FAST_FINGERS_RETRO_TAP,
  RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY,
  RULE_DECISION_STUCK,
} from "./mixed";

export const REGISTRY: ReadonlyArray<Rule> = [
  // Mixed first (lower priority numbers)
  RULE_BIDIRECTIONAL_MISFIRE_FLAVOR_PIVOT,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_PRIOR_IDLE,
  RULE_HOME_ROW_MODS_CLASSIC_COMBO_POSITIONAL,
  RULE_FAST_FINGERS_TERM,
  RULE_FAST_FINGERS_RETRO_TAP,
  RULE_QUICK_TAP_VS_PRIOR_IDLE_CLARIFY,
  RULE_DECISION_STUCK,
  // Single rules
  RULE_TAP_MISFIRE_RAISE_TERM,
  RULE_HOLD_MISFIRE_LOWER_TERM,
  RULE_HOLD_MISFIRE_ENABLE_RETRO_TAP,
  RULE_TAP_MISFIRE_ENABLE_PRIOR_IDLE,
  RULE_SAME_HAND_POSITIONAL,
  RULE_FLAVOR_BALANCED_ON_TAP_MISFIRE,
  RULE_FLAVOR_TAP_PREFERRED_ON_HOLD_MISFIRE,
  RULE_QUICK_TAP_AFTER_TAP_BURST,
  RULE_HOLD_WHILE_UNDECIDED_MARATHON_HOLD,
  RULE_TERM_FITS_DISTRIBUTION,
];

function defaultConfidence(n: number): Confidence {
  if (n < THRESH.confLowMax) return "low";
  if (n < THRESH.confMediumMax) return "medium";
  return "high";
}

function buildCard(rule: Rule, signals: AggregatedSignals, def: HoldTapDefinition): RecommendationCard {
  const proposed = rule.computeProposed(signals, def);
  const desc = findDescription(rule.parameter);
  const conf = (rule.confidence ?? defaultConfidence)(signals.completedRunCount);
  const card: RecommendationCard = {
    ruleId: rule.id,
    parameter: rule.parameter,
    parameterDisplayName: desc?.displayName ?? String(rule.parameter),
    parameterDescription: desc?.short ?? "",
    currentValue: (def as Record<string, unknown>)[rule.parameter as string],
    proposedValue: proposed,
    reason: rule.reasonTemplate(signals, def, proposed),
    confidence: conf,
    sampleSize: signals.completedRunCount,
  };
  if (rule.groupId) card.groupId = rule.groupId;
  return card;
}

export function evaluateRules(
  signals: AggregatedSignals,
  def: HoldTapDefinition,
  dismissed: ReadonlySet<string>,
): RecommendationCard[] {
  const sorted = [...REGISTRY].sort((a, b) => a.priority - b.priority);
  const out: RecommendationCard[] = [];
  const suppressedParams = new Set<keyof HoldTapDefinition>();
  const paramHasCard = new Set<keyof HoldTapDefinition>();

  for (const rule of sorted) {
    if (dismissed.has(rule.id)) continue;
    if (suppressedParams.has(rule.parameter)) continue;
    if (paramHasCard.has(rule.parameter) && !rule.groupId) continue;
    if (!rule.appliesWhen(signals, def)) continue;

    out.push(buildCard(rule, signals, def));
    paramHasCard.add(rule.parameter);
    if (rule.suppresses) {
      for (const p of rule.suppresses) suppressedParams.add(p);
    }
  }
  return out;
}
