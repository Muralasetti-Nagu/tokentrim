export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-5xl font-bold tracking-tight">TokenTrim</h1>
      <p className="max-w-xl text-lg text-neutral-600">
        Find out how much your team is overpaying for LLM APIs — and exactly
        which model, caching, and batching changes would cut the bill.
      </p>
      <p className="text-sm text-neutral-400">
        Free tool by Meterline. No login. Results in two minutes.
      </p>
    </main>
  );
}