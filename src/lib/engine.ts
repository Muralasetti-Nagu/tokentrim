import { PROVIDERS, getModel, getProvider } from "./pricing";

export interface WorkloadInput {
  providerId: string;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  // percentages 0-100
  cacheablePct: number;
  batchEligiblePct: number;
  downgradeEligiblePct: number;
  routingEligiblePct: number;
  committedCapacity: boolean;
}

export interface LeverSaving {
  id: "downgrade" | "caching" | "batch" | "routing" | "committed";
  label: string;
  saving: number;
}

export interface EngineResult {
  baselineMonthlyCost: number;
  finalMonthlyCost: number;
  totalSaving: number;
  savingsPct: number;
  levers: LeverSaving[];
}

function validate(input: WorkloadInput): void {
  const numbers = [
    input.monthlyRequests,
    input.avgInputTokens,
    input.avgOutputTokens,
    input.cacheablePct,
    input.batchEligiblePct,
    input.downgradeEligiblePct,
    input.routingEligiblePct,
  ];
  if (numbers.some((n) => !Number.isFinite(n) || n < 0)) {
    throw new Error("Workload numbers must be zero or positive.");
  }
  const pcts = [
    input.cacheablePct,
    input.batchEligiblePct,
    input.downgradeEligiblePct,
    input.routingEligiblePct,
  ];
  if (pcts.some((p) => p > 100)) {
    throw new Error("Percentages must be between 0 and 100.");
  }
}

function monthlyCost(
  inputPer1M: number,
  outputPer1M: number,
  input: WorkloadInput,
): number {
  const inputCost =
    (input.monthlyRequests * input.avgInputTokens * inputPer1M) / 1_000_000;
  const outputCost =
    (input.monthlyRequests * input.avgOutputTokens * outputPer1M) / 1_000_000;
  return inputCost + outputCost;
}

export function runEngine(input: WorkloadInput): EngineResult {
  validate(input);

  const provider = getProvider(input.providerId);
  const model = getModel(input.providerId, input.modelId);
  if (!provider || !model) {
    throw new Error(`Unknown provider or model: ${input.providerId}/${input.modelId}`);
  }

  const baseline = monthlyCost(model.inputPer1M, model.outputPer1M, input);
  const inputCost =
    (input.monthlyRequests * input.avgInputTokens * model.inputPer1M) / 1_000_000;

  // Each lever is a rate taken off the REMAINING cost, in a fixed order.
  // That is what prevents double-counting: total saving can never
  // exceed the baseline, and final cost can never go below zero.
  const rates: { id: LeverSaving["id"]; label: string; rate: number }[] = [];

  // 1. Downgrade: eligible share repriced at the cheaper same-provider model
  const downgradeModel = model.downgradeToId
    ? getModel(input.providerId, model.downgradeToId)
    : undefined;
  const downgradeRate =
    baseline > 0 && downgradeModel
      ? (input.downgradeEligiblePct / 100) *
        Math.max(
          0,
          1 -
            monthlyCost(downgradeModel.inputPer1M, downgradeModel.outputPer1M, input) /
              baseline,
        )
      : 0;
  rates.push({ id: "downgrade", label: "Model downgrade", rate: downgradeRate });

  // 2. Caching: cacheable share of input repriced at the cached rate.
  //    Null cached rate (Mistral Small 4) means the lever is unavailable.
  const cachingRate =
    baseline > 0 && model.cachedInputPer1M !== null && model.inputPer1M > 0
      ? (input.cacheablePct / 100) *
        (inputCost / baseline) *
        (1 - model.cachedInputPer1M / model.inputPer1M)
      : 0;
  rates.push({ id: "caching", label: "Prompt caching", rate: cachingRate });

  // 3. Batch: provider-specific discount (50% most, 20% xAI, 0% DeepSeek)
  rates.push({
    id: "batch",
    label: "Batch API",
    rate: (input.batchEligiblePct / 100) * provider.batchDiscount,
  });

  // 4. Routing: eligible share moved to the cheapest same-tier model
  //    across all providers (quality-preserving, so same tier only)
  const sameTierCosts = PROVIDERS.flatMap((p) =>
    p.models
      .filter((m) => m.tier === model.tier)
      .map((m) => monthlyCost(m.inputPer1M, m.outputPer1M, input)),
  );
  const cheapestSameTier = Math.min(...sameTierCosts);
  const routingRate =
    baseline > 0
      ? (input.routingEligiblePct / 100) *
        Math.max(0, 1 - cheapestSameTier / baseline)
      : 0;
  rates.push({ id: "routing", label: "Cross-provider routing", rate: routingRate });

  // 5. Committed capacity: flat 20% off whatever remains, applied last
  rates.push({
    id: "committed",
    label: "Committed capacity (20%)",
    rate: input.committedCapacity ? 0.2 : 0,
  });

  let remaining = baseline;
  const levers: LeverSaving[] = rates.map(({ id, label, rate }) => {
    const saving = remaining * rate;
    remaining -= saving;
    return { id, label, saving };
  });

  const totalSaving = baseline - remaining;
  return {
    baselineMonthlyCost: baseline,
    finalMonthlyCost: remaining,
    totalSaving,
    savingsPct: baseline > 0 ? (totalSaving / baseline) * 100 : 0,
    levers,
  };
}