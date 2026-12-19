"use client";

import { useMemo, useState } from "react";
import WorkloadForm from "@/components/WorkloadForm";
import ResultsPanel from "@/components/ResultsPanel";
import IntakeBox from "@/components/IntakeBox";
import LeadCapture from "@/components/LeadCapture";
import { runEngine, type WorkloadInput } from "@/lib/engine";

const DEFAULT_WORKLOAD: WorkloadInput = {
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

export default function Home() {
  const [workload, setWorkload] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
  const result = useMemo(() => runEngine(workload), [workload]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          See how much your LLM bill overpays
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-gray-300">
          Enter your workload and TokenTrim shows what downgrade, caching,
          batch, routing, and committed capacity would save — with the math
          shown, lever by lever.
        </p>
      </header>

      <div className="mb-8">
        <IntakeBox onParsed={setWorkload} />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-sm font-semibold text-gray-700">Your workload</h2>
          <WorkloadForm value={workload} onChange={setWorkload} />
        </section>

        <ResultsPanel workload={workload} result={result} />
      </div>

      <div className="mt-8">
      <LeadCapture
        current={result.baselineMonthlyCost}
        optimised={result.finalMonthlyCost}
        saving={result.totalSaving}
        />
      </div>

      <footer className="mt-10 text-center text-xs text-gray-400">
        Prices are a December 2026 snapshot from official provider pricing
        pages. Estimates only — your actual bill depends on your traffic.
      </footer>
    </main>
  );
}