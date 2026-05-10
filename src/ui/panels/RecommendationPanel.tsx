import { useRecommendationStore } from "@/state/recommendationStore";
import { Section } from "@/ui/components/Section";
import { RecommendationCard } from "./RecommendationCard";
import { MeasurementHeader } from "./MeasurementHeader";
import { TryGuide } from "./TryGuide";

export function RecommendationPanel() {
  const cards = useRecommendationStore((s) => s.cards);

  const groups = new Map<string, typeof cards>();
  for (const c of cards) {
    const k = c.groupId ?? `__${c.ruleId}`;
    const list = groups.get(k) ?? [];
    list.push(c);
    groups.set(k, list);
  }

  return (
    <Section label="Recommendation" meta={cards.length > 0 ? cards.length : undefined}>
      <div className="space-y-6">
        <MeasurementHeader />
        {cards.length === 0 ? (
          <TryGuide />
        ) : (
          <div className="space-y-5">
            {[...groups.values()].map((groupCards) => (
              <div key={groupCards[0]!.ruleId} className="space-y-5">
                {groupCards.map((c) => (
                  <RecommendationCard
                    key={c.ruleId}
                    card={c}
                    groupSiblings={groupCards.filter((x) => x !== c)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
