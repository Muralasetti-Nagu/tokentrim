import { describe, expect, it } from "vitest";
import { parseWorkload } from "./intake";

const valid = {
  providerId: "openai",
  modelId: "gpt-6.2-sol",
  monthlyRequests: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  cacheablePct: 40,
  batchEligiblePct: 30,
  downgradeEligiblePct: 50,
  routingEligiblePct: 20,
  committedCapacity: false,
};

describe("parseWorkload", () => {
  it("accepts a valid workload", () => {
    const r = parseWorkload(valid);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.monthlyRequests).toBe(100_000);
      expect(r.value.cacheablePct).toBe(40);
    }
  });

  it("defaults missing percentages and committedCapacity to 0/false", () => {
    const r = parseWorkload({
      providerId: "anthropic",
      modelId: "claude-sonnet-5.5",
      monthlyRequests: 5_000,
      avgInputTokens: 800,
      avgOutputTokens: 300,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.cacheablePct).toBe(0);
      expect(r.value.committedCapacity).toBe(false);
    }
  });

  it("rejects an unknown provider or model", () => {
    const r = parseWorkload({ ...valid, modelId: "gpt-99-ultra" });
    expect(r.ok).toBe(false);
  });

  it("rejects a percentage over 100", () => {
    const r = parseWorkload({ ...valid, cacheablePct: 150 });
    expect(r.ok).toBe(false);
  });

  it("rejects negative numbers and non-object input", () => {
    expect(parseWorkload({ ...valid, monthlyRequests: -5 }).ok).toBe(false);
    expect(parseWorkload("just some text").ok).toBe(false);
    expect(parseWorkload(null).ok).toBe(false);
  });
});