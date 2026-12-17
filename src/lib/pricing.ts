// TokenTrim pricing data — USD per 1M tokens, standard tier.
// Snapshot collected Dec 17, 2026. Each price must be confirmed on the
// provider's official pricing page before PRICING_SOURCES.md is written.

export type Tier = "frontier" | "high" | "mid" | "mid-low" | "cheap";

export interface ModelPricing {
  id: string;
  name: string;
  tier: Tier;
  inputPer1M: number;
  // null = provider does not publish a cached rate; engine must not guess one
  cachedInputPer1M: number | null;
  outputPer1M: number;
  // cheaper same-provider model this workload could downgrade to
  downgradeToId: string | null;
  note?: string;
}

export interface ProviderPricing {
  id: string;
  name: string;
  // fraction saved on batch-eligible work, e.g. 0.5 = 50% off
  batchDiscount: number;
  models: ModelPricing[];
}

export const PROVIDERS: ProviderPricing[] = [
  {
    id: "openai",
    name: "OpenAI",
    batchDiscount: 0.5,
    models: [
      { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", tier: "frontier", inputPer1M: 8, cachedInputPer1M: 0.4, outputPer1M: 40, downgradeToId: "gpt-6.2-sol" },
      { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", tier: "mid", inputPer1M: 2, cachedInputPer1M: 0.1, outputPer1M: 10, downgradeToId: "gpt-6.1-terra" },
      { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", tier: "mid-low", inputPer1M: 1, cachedInputPer1M: 0.05, outputPer1M: 5, downgradeToId: "gpt-6-luna" },
      { id: "gpt-6-luna", name: "GPT-6 Luna", tier: "cheap", inputPer1M: 0.1, cachedInputPer1M: 0.01, outputPer1M: 0.5, downgradeToId: null },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    batchDiscount: 0.5,
    models: [
      { id: "claude-fable-5.2", name: "Claude Fable 5.2", tier: "frontier", inputPer1M: 8, cachedInputPer1M: 0.2, outputPer1M: 40, downgradeToId: "claude-opus-5.5" },
      { id: "claude-opus-5.5", name: "Claude Opus 5.5", tier: "high", inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20, downgradeToId: "claude-sonnet-5.5" },
      { id: "claude-sonnet-5.5", name: "Claude Sonnet 5.5", tier: "mid", inputPer1M: 2, cachedInputPer1M: 0.1, outputPer1M: 10, downgradeToId: "claude-haiku-5.5" },
      { id: "claude-haiku-5.5", name: "Claude Haiku 5.5", tier: "cheap", inputPer1M: 0.1, cachedInputPer1M: 0.01, outputPer1M: 0.5, downgradeToId: null, note: "Rate for prompts up to 100K tokens; larger prompts bill higher." },
    ],
  },
  {
    id: "google",
    name: "Google Gemini",
    batchDiscount: 0.5,
    models: [
      { id: "gemini-3.1-pro", name: "Gemini 3.1 Pro", tier: "high", inputPer1M: 2, cachedInputPer1M: 0.2, outputPer1M: 12, downgradeToId: "gemini-3.8-flash", note: "Rate for prompts up to 200K tokens." },
      { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", tier: "mid", inputPer1M: 0.75, cachedInputPer1M: 0.075, outputPer1M: 3.75, downgradeToId: "gemini-3.1-flash-lite", note: "Promotional price through Dec 31, 2026; doubles Jan 1, 2027." },
      { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash-Lite", tier: "cheap", inputPer1M: 0.25, cachedInputPer1M: 0.025, outputPer1M: 1.5, downgradeToId: null },
    ],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    batchDiscount: 0, // no batch discount published — do not invent one
    models: [
      { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", tier: "high", inputPer1M: 1.32, cachedInputPer1M: 0.044, outputPer1M: 3.96, downgradeToId: "deepseek-v4.1-flash", note: "Peak rate; off-peak is half." },
      { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", tier: "cheap", inputPer1M: 0.3, cachedInputPer1M: 0.006, outputPer1M: 1.2, downgradeToId: null, note: "Peak rate; off-peak is half." },
    ],
  },
  {
    id: "mistral",
    name: "Mistral",
    batchDiscount: 0.5,
    models: [
      { id: "mistral-large-4", name: "Mistral Large 4", tier: "high", inputPer1M: 0.7, cachedInputPer1M: 0.07, outputPer1M: 2.1, downgradeToId: "mistral-small-4" },
      { id: "mistral-small-4", name: "Mistral Small 4", tier: "cheap", inputPer1M: 0.15, cachedInputPer1M: null, outputPer1M: 0.6, downgradeToId: null, note: "No cached rate published; caching lever unavailable for this model." },
    ],
  },
  {
    id: "xai",
    name: "xAI",
    batchDiscount: 0.2, // 20% off, not the usual 50%
    models: [
      { id: "grok-4.7", name: "Grok 4.7", tier: "high", inputPer1M: 2, cachedInputPer1M: 0.5, outputPer1M: 6, downgradeToId: "grok-4.3", note: "Rate for prompts under 200K tokens; larger prompts double." },
      { id: "grok-4.3", name: "Grok 4.3", tier: "mid", inputPer1M: 1.25, cachedInputPer1M: 0.2, outputPer1M: 2.5, downgradeToId: null, note: "Rate for prompts under 200K tokens; larger prompts double." },
    ],
  },
];

export function getProvider(providerId: string): ProviderPricing | undefined {
  return PROVIDERS.find((p) => p.id === providerId);
}

export function getModel(
  providerId: string,
  modelId: string,
): ModelPricing | undefined {
  return getProvider(providerId)?.models.find((m) => m.id === modelId);
}