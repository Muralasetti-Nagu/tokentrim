import type { WorkloadInput } from "./engine";
import { getModel } from "./pricing";

export type IntakeResult =
  | { ok: true; value: WorkloadInput }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNumber(
  obj: Record<string, unknown>,
  field: string,
): number | null {
  const raw = obj[field];
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) {
    return null;
  }
  return raw;
}

export function parseWorkload(value: unknown): IntakeResult {
  if (!isRecord(value)) {
    return { ok: false, error: "Expected a JSON object." };
  }

  const providerId = value.providerId;
  const modelId = value.modelId;
  if (typeof providerId !== "string" || typeof modelId !== "string") {
    return { ok: false, error: "providerId and modelId must be strings." };
  }
  if (!getModel(providerId, modelId)) {
    return {
      ok: false,
      error: `Unknown provider or model: ${providerId}/${modelId}`,
    };
  }

  const monthlyRequests = readNumber(value, "monthlyRequests");
  const avgInputTokens = readNumber(value, "avgInputTokens");
  const avgOutputTokens = readNumber(value, "avgOutputTokens");
  if (monthlyRequests === null || avgInputTokens === null || avgOutputTokens === null) {
    return {
      ok: false,
      error: "monthlyRequests, avgInputTokens and avgOutputTokens must be non-negative numbers.",
    };
  }

  const pctFields = [
    "cacheablePct",
    "batchEligiblePct",
    "downgradeEligiblePct",
    "routingEligiblePct",
  ] as const;

  const pcts: Record<(typeof pctFields)[number], number> = {
    cacheablePct: 0,
    batchEligiblePct: 0,
    downgradeEligiblePct: 0,
    routingEligiblePct: 0,
  };

  for (const field of pctFields) {
    if (value[field] === undefined) continue; // missing percentage means 0
    const n = readNumber(value, field);
    if (n === null || n > 100) {
      return { ok: false, error: `${field} must be between 0 and 100.` };
    }
    pcts[field] = n;
  }

  const committedCapacity = value.committedCapacity ?? false;
  if (typeof committedCapacity !== "boolean") {
    return { ok: false, error: "committedCapacity must be true or false." };
  }

  return {
    ok: true,
    value: {
      providerId,
      modelId,
      monthlyRequests,
      avgInputTokens,
      avgOutputTokens,
      ...pcts,
      committedCapacity,
    },
  };
}