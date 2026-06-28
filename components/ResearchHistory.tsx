"use client";

import { HistoryEntry } from "@/lib/historyStore";
import { CollapsibleSection } from "@/components/CollapsibleSection";

const decisionBadge: Record<string, string> = {
  INVEST: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  PASS: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  WATCH: "border-amber-500/30 bg-amber-500/10 text-amber-400"
};

export function ResearchHistory({
  history,
  onSelect,
  onClear
}: {
  history: HistoryEntry[];
  onSelect: (companyName: string) => void;
  onClear: () => void;
}) {
  if (history.length === 0) return null;

  return (
    <CollapsibleSection title={`Research History (${history.length})`}>
      <div className="flex justify-end mb-3">
        <button
          onClick={onClear}
          className="text-[10px] text-muted/50 hover:text-rose-400 transition-colors uppercase tracking-wider font-semibold"
        >
          Clear All History
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {history.map((entry, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(entry.companyName)}
            className="group flex flex-col gap-2 rounded-xl border border-white/5 bg-white/[0.015] p-3 text-left transition-all duration-300 hover:border-teal-500/20 hover:bg-white/[0.03] active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink group-hover:text-teal-400 transition-colors">
                {entry.companyName}
              </span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${decisionBadge[entry.decision] || decisionBadge.WATCH}`}>
                {entry.decision}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-muted/60">
              <span>{entry.date}</span>
              <span>•</span>
              <span>Agreement: {entry.agreementRate}</span>
            </div>
          </button>
        ))}
      </div>
    </CollapsibleSection>
  );
}
