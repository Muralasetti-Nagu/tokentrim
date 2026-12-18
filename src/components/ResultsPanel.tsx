import type { EngineResult, WorkloadInput } from "@/lib/engine";
import { getModel, getProvider } from "@/lib/pricing";
import LeverChart from "./LeverChart";

interface Props {
  workload: WorkloadInput;
  result: EngineResult;
}

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export default function ResultsPanel({ workload, result }: Props) {
  const provider = getProvider(workload.providerId);
  const model = getModel(workload.providerId, workload.modelId);

  const notes: string[] = [];
  if (provider && provider.batchDiscount === 0 && workload.batchEligiblePct > 0) {
    notes.push(`${provider.name} publishes no batch discount, so the batch lever saves $0.`);
  }
  if (model && model.cachedInputPer1M === null && workload.cacheablePct > 0) {
    notes.push(`${model.name} has no published cached rate, so the caching lever saves $0.`);
  }
  if (model && model.downgradeToId === null && workload.downgradeEligiblePct > 0) {
    notes.push(`${model.name} is already the cheapest model from ${provider?.name}, so downgrade saves $0.`);
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-sm">
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500">Current</p>
          <p className="mt-1 text-2xl font-bold">{money.format(result.baselineMonthlyCost)}</p>
          <p className="text-xs text-gray-500">per month</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500">Optimised</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {money.format(result.finalMonthlyCost)}
          </p>
          <p className="text-xs text-gray-500">per month</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500">You save</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {money.format(result.totalSaving)}
          </p>
          <p className="text-xs text-gray-500">
            {result.savingsPct.toFixed(1)}% · {money.format(result.totalSaving * 12)}/year
          </p>
        </div>
      </div>

      <hr className="my-6 border-gray-100" />

      <h2 className="mb-4 text-sm font-semibold text-gray-700">
        Where the saving comes from
      </h2>
      <LeverChart
        levers={result.levers}
        baseline={result.baselineMonthlyCost}
        formatMoney={(n) => money.format(n)}
      />

      {notes.length > 0 && (
        <ul className="mt-5 space-y-1 text-xs text-gray-500">
          {notes.map((note) => (
            <li key={note}>• {note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}