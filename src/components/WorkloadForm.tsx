"use client";

import type { WorkloadInput } from "@/lib/engine";
import { PROVIDERS, getProvider } from "@/lib/pricing";

interface Props {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
}

function parseNumber(raw: string): number {
  // Empty field -> 0, never NaN (the engine rejects NaN)
  return Number(raw) || 0;
}

function clampPct(n: number): number {
  return Math.min(100, Math.max(0, n));
}

export default function WorkloadForm({ value, onChange }: Props) {
  const provider = getProvider(value.providerId);

  function update(patch: Partial<WorkloadInput>) {
    onChange({ ...value, ...patch });
  }

  function handleProviderChange(providerId: string) {
    const next = getProvider(providerId);
    if (!next) return;
    // Reset model to the new provider's first model, otherwise the
    // engine gets a model that does not belong to this provider.
    update({ providerId, modelId: next.models[0].id });
  }

  const inputClass =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-500 focus:border-black focus:outline-none";
  const labelClass = "block text-sm font-medium text-gray-700";
  const helperClass = "mt-1 text-xs text-gray-500";

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="provider" className={labelClass}>Provider</label>
        <select
          id="provider"
          className={inputClass}
          value={value.providerId}
          onChange={(e) => handleProviderChange(e.target.value)}
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="model" className={labelClass}>Model</label>
        <select
          id="model"
          className={inputClass}
          value={value.modelId}
          onChange={(e) => update({ modelId: e.target.value })}
        >
          {provider?.models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — ${m.inputPer1M} / ${m.outputPer1M} per 1M
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="requests" className={labelClass}>Monthly requests</label>
        <input
          id="requests"
          type="number"
          min={0}
          className={inputClass}
          value={value.monthlyRequests}
          onChange={(e) => update({ monthlyRequests: parseNumber(e.target.value) })}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="inputTokens" className={labelClass}>Avg input tokens / request</label>
          <input
            id="inputTokens"
            type="number"
            min={0}
            className={inputClass}
            value={value.avgInputTokens}
            onChange={(e) => update({ avgInputTokens: parseNumber(e.target.value) })}
          />
        </div>
        <div>
          <label htmlFor="outputTokens" className={labelClass}>Avg output tokens / request</label>
          <input
            id="outputTokens"
            type="number"
            min={0}
            className={inputClass}
            value={value.avgOutputTokens}
            onChange={(e) => update({ avgOutputTokens: parseNumber(e.target.value) })}
          />
        </div>
      </div>

      <PercentField
        id="cacheable"
        label="Cacheable input %"
        helper="Share of input that repeats, like a system prompt or shared context."
        value={value.cacheablePct}
        onChange={(n) => update({ cacheablePct: n })}
        inputClass={inputClass}
        labelClass={labelClass}
        helperClass={helperClass}
      />
      <PercentField
        id="batch"
        label="Batch-eligible %"
        helper="Share of work that can wait a few hours instead of answering instantly."
        value={value.batchEligiblePct}
        onChange={(n) => update({ batchEligiblePct: n })}
        inputClass={inputClass}
        labelClass={labelClass}
        helperClass={helperClass}
      />
      <PercentField
        id="downgrade"
        label="Downgrade-eligible %"
        helper="Share of work simple enough for the cheaper model below yours."
        value={value.downgradeEligiblePct}
        onChange={(n) => update({ downgradeEligiblePct: n })}
        inputClass={inputClass}
        labelClass={labelClass}
        helperClass={helperClass}
      />
      <PercentField
        id="routing"
        label="Routing-eligible %"
        helper="Share you could move to the cheapest same-tier model from any provider."
        value={value.routingEligiblePct}
        onChange={(n) => update({ routingEligiblePct: n })}
        inputClass={inputClass}
        labelClass={labelClass}
        helperClass={helperClass}
      />

      <label htmlFor="committed" className="flex items-center gap-2 text-sm text-gray-700">
        <input
          id="committed"
          type="checkbox"
          checked={value.committedCapacity}
          onChange={(e) => update({ committedCapacity: e.target.checked })}
        />
        Committed capacity (20% off the remainder)
      </label>
    </div>
  );
}

interface PercentFieldProps {
  id: string;
  label: string;
  helper: string;
  value: number;
  onChange: (n: number) => void;
  inputClass: string;
  labelClass: string;
  helperClass: string;
}

function PercentField({
  id, label, helper, value, onChange, inputClass, labelClass, helperClass,
}: PercentFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          className="flex-1"
          value={value}
          onChange={(e) => onChange(clampPct(parseNumber(e.target.value)))}
        />
        <input
          type="number"
          min={0}
          max={100}
          aria-label={`${label} value`}
          className={`${inputClass} w-20`}
          value={value}
          onChange={(e) => onChange(clampPct(parseNumber(e.target.value)))}
        />
      </div>
      <p className={helperClass}>{helper}</p>
    </div>
  );
}