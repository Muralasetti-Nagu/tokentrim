import type { LeverSaving } from "@/lib/engine";

interface Props {
  levers: LeverSaving[];
  baseline: number;
  formatMoney: (n: number) => string;
}

export default function LeverChart({ levers, baseline, formatMoney }: Props) {
  return (
    <div className="space-y-3">
      {levers.map((lever) => {
        const widthPct =
          baseline > 0 ? Math.min(100, (lever.saving / baseline) * 100) : 0;
        return (
          <div key={lever.id}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-gray-700">{lever.label}</span>
              <span className="font-medium">{formatMoney(lever.saving)}</span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-gray-200">
              <div
                className="h-2.5 rounded-full bg-emerald-500 transition-all"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}