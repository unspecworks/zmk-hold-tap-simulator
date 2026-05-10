import type { IntentStep } from "@/scenarios/types";
import { buildIntentForKoreanWord } from "./intentForKoreanWord";
import { buildIntentForEnglishWord } from "./intentForEnglishWord";

/**
 * Dispatch by category. typing-ko goes through the 두벌식 jamo decomposer;
 * everything else goes through the ASCII char-by-char mapper. Mixed Korean
 * text inside an English prompt (or vice versa) is unusual and intentionally
 * not handled — pick the category that matches the dominant content.
 */
export function buildIntentForPrompt(
  category: string,
  text: string,
): IntentStep[] {
  if (category === "typing-ko") {
    return buildIntentForKoreanWord(text);
  }
  return buildIntentForEnglishWord(text);
}
