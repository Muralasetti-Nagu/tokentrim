"use client";

import { useState } from "react";

export default function LeadCapture({
  current,
  optimised,
  saving,
}: {
  current: number;
  optimised: number;
  saving: number;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit() {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          summary: { current, optimised, saving },
        }),
      });
      const data = await response.json();
      setMessage(
        response.ok
          ? data.message
          : (data.error ?? "Couldn't save your email. Please try again."),
      );
      if (response.ok) setEmail("");
    } catch {
      setMessage("Couldn't save your email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl bg-white p-5 text-gray-900 shadow">
      <h2 className="text-lg font-semibold">Email me this report</h2>
      <p className="mt-1 text-sm text-gray-600">
        Get the savings summary in your inbox. One email, no spam.
      </p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-900 placeholder-gray-400"
        />
        <button
          onClick={handleSubmit}
          disabled={loading || !email.includes("@")}
          className="rounded-lg bg-gray-900 px-4 py-2 font-medium whitespace-nowrap text-white disabled:opacity-50"
        >
          {loading ? "Sending..." : "Send report"}
        </button>
      </div>
      {message && <p className="mt-3 text-sm text-gray-700">{message}</p>}
    </section>
  );
}