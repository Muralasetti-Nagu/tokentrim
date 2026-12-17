import { describe, expect, it } from "vitest";
import { runEngine, type WorkloadInput } from "./engine";

// GPT-6.2 Sol: $2 input / $10 output per 1M tokens.
// 100k requests x 1,000 in = 100M input tokens -> $200
// 100k requests x 500 out  = 50M output tokens -> $500
// Baseline = $700. Every expected value below is hand-calculated from this.
const base: WorkloadInput = {
  providerId: "openai",
  modelId: "gpt-6.2-sol",
  monthlyRequests: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  cacheablePct: 0,
  batchEligiblePct: 0,
  downgradeEligiblePct: 0,
  routingEligiblePct: 0,
  committedCapacity: false,
};

function lever(result: ReturnType<typeof runEngine>, id: string) {
  return result.levers.find((l) => l.id === id)!.saving;
}

describe("runEngine", () => {
  it("calculates the baseline cost", () => {
    const r = runEngine(base);
    expect(r.baselineMonthlyCost).toBeCloseTo(700);
    expect(r.finalMonthlyCost).toBeCloseTo(700);
    expect(r.totalSaving).toBeCloseTo(0);
  });

  it("zero requests means zero cost and zero saving", () => {
    const r = runEngine({ ...base, monthlyRequests: 0, cacheablePct: 100, committedCapacity: true });
    expect(r.baselineMonthlyCost).toBe(0);
    expect(r.finalMonthlyCost).toBe(0);
    expect(r.savingsPct).toBe(0);
  });

  it("downgrade: 50% eligible to a half-price model saves 25%", () => {
    // Terra is $1/$5, exactly half of Sol. 50% of work at half price
    // saves 25% of $700 = $175.
    const r = runEngine({ ...base, downgradeEligiblePct: 50 });
    expect(lever(r, "downgrade")).toBeCloseTo(175);
    expect(r.finalMonthlyCost).toBeCloseTo(525);
  });

  it("caching: 100% cacheable reprices all input at the cached rate", () => {
    // Input $200 at $2/1M becomes $10 at $0.10/1M cached. Saving $190.
    const r = runEngine({ ...base, cacheablePct: 100 });
    expect(lever(r, "caching")).toBeCloseTo(190);
    expect(r.finalMonthlyCost).toBeCloseTo(510);
  });

  it("batch: OpenAI 50%, xAI 20%, DeepSeek 0%", () => {
    const openai = runEngine({ ...base, batchEligiblePct: 100 });
    expect(lever(openai, "batch")).toBeCloseTo(350);

    // Grok 4.7: $2/$6 -> baseline $200 + $300 = $500; 20% = $100.
    const xai = runEngine({ ...base, providerId: "xai", modelId: "grok-4.7", batchEligiblePct: 100 });
    expect(lever(xai, "batch")).toBeCloseTo(100);

    const deepseek = runEngine({ ...base, providerId: "deepseek", modelId: "deepseek-v4-pro", batchEligiblePct: 100 });
    expect(lever(deepseek, "batch")).toBe(0);
  });

  it("routing: moves eligible share to the cheapest same-tier model", () => {
    // Claude Sonnet 5.5 baseline $700. Cheapest mid-tier is Grok 4.3
    // at $1.25/$2.50 -> $125 + $125 = $250. 100% routed saves $450.
    const r = runEngine({
      ...base,
      providerId: "anthropic",
      modelId: "claude-sonnet-5.5",
      routingEligiblePct: 100,
    });
    expect(lever(r, "routing")).toBeCloseTo(450);
    expect(r.finalMonthlyCost).toBeCloseTo(250);
  });

  it("committed capacity applies last, on the remainder", () => {
    // Batch 100% takes $700 -> $350. Committed 20% of $350 = $70,
    // not 20% of $700 = $140. Final $280.
    const r = runEngine({ ...base, batchEligiblePct: 100, committedCapacity: true });
    expect(lever(r, "committed")).toBeCloseTo(70);
    expect(r.finalMonthlyCost).toBeCloseTo(280);
  });

  it("all levers at 100% never double-count or go below zero", () => {
    const r = runEngine({
      ...base,
      cacheablePct: 100,
      batchEligiblePct: 100,
      downgradeEligiblePct: 100,
      routingEligiblePct: 100,
      committedCapacity: true,
    });
    expect(r.finalMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(r.finalMonthlyCost).toBeLessThanOrEqual(r.baselineMonthlyCost);
    const leverSum = r.levers.reduce((sum, l) => sum + l.saving, 0);
    expect(leverSum).toBeCloseTo(r.totalSaving);
  });

  it("null cached rate (Mistral Small 4) gives zero caching saving", () => {
    const r = runEngine({
      ...base,
      providerId: "mistral",
      modelId: "mistral-small-4",
      cacheablePct: 100,
    });
    expect(lever(r, "caching")).toBe(0);
  });

  it("rejects percentages over 100 and negative numbers", () => {
    expect(() => runEngine({ ...base, cacheablePct: 101 })).toThrow();
    expect(() => runEngine({ ...base, monthlyRequests: -1 })).toThrow();
  });

  it("rejects unknown provider or model", () => {
    expect(() => runEngine({ ...base, modelId: "gpt-99" })).toThrow();
  });
});