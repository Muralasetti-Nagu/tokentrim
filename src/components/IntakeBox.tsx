"use client";

import { useState } from "react";
import type { WorkloadInput } from "@/lib/engine";

export default function IntakeBox({
  onParsed,
}: {
  onParsed: (workload: WorkloadInput) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? "Couldn't read that — fill the form below instead.");
        return;
      }
      onParsed(data.workload as WorkloadInput);
      setMessage("Filled the form below from your description — check the numbers and adjust anything wrong.");
    } catch {
      setMessage("Couldn't read that — fill the form below instead.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl bg-white p-5 text-gray-900 shadow">
      <h2 className="text-lg font-semibold">Describe your usage in plain English</h2>
      <p className="mt-1 text-sm text-gray-600">
        Example: We use GPT-6.2 Sol for a support chatbot, 50,000 requests a
        month, about 1,200 input and 400 output tokens each. Half the input
        is the same system prompt, 30% can run as batch.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={2000}
        placeholder="Which model, how many requests, token sizes, anything cacheable or batchable..."
        className="mt-3 w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 placeholder-gray-400"
      />
      <button
        onClick={handleSubmit}
        disabled={loading || text.trim().length < 10}
        className="mt-3 rounded-lg bg-gray-900 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {loading ? "Reading..." : "Fill the form for me"}
      </button>
      {message && <p className="mt-3 text-sm text-gray-700">{message}</p>}
    </section>
  );
}