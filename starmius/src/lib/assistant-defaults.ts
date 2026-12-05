import type { AssistantSettings } from "./types";

export const ASSISTANT_NAME = "Starmius AI";

export const DEFAULT_SUGGESTIONS = [
  "Which cream is best for dry skin?",
  "How much is delivery to Lagos?",
  "How can I pay?",
  "Where is my order?",
];

export function defaultAssistant(): AssistantSettings {
  return { enabled: false, knowledge: "", dailyCap: 300, suggestions: [...DEFAULT_SUGGESTIONS] };
}
