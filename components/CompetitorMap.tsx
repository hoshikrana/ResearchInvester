"use client";

import { CollapsibleSection } from "@/components/CollapsibleSection";

interface Competitor {
  name: string;
  relationship: string;
  threatLevel: "high" | "medium" | "low";
}

interface CompetitorMapProps {
  companyName: string;
  competitors: Competitor[];
}

const threatColors = {
  high: { bg: "bg-rose-500/10", border: "border-rose-500/30", text: "text-rose-400", dot: "bg-rose-400" },
  medium: { bg: "bg-amber-500/10", border: "border-amber-500/30", text: "text-amber-400", dot: "bg-amber-400" },
  low: { bg: "bg-emerald-500/10", border: "border-emerald-500/30", text: "text-emerald-400", dot: "bg-emerald-400" }
};

export function CompetitorMap({ companyName, competitors }: CompetitorMapProps) {
  if (!competitors || competitors.length === 0) return null;

  return (
    <CollapsibleSection title="Competitive Landscape" defaultOpen>
      <div className="relative flex flex-col items-center gap-6 pt-2">
        {/* Center company */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-teal-500 bg-teal-950/60 shadow-lg shadow-teal-500/20">
            <svg className="h-7 w-7 stroke-teal-400" viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
              <path d="M3 21V7l9-4 9 4v14M3 21h18M9 21V11h6v10" />
            </svg>
          </div>
          <span className="mt-2 text-sm font-bold text-ink tracking-tight">{companyName}</span>
          <span className="text-[10px] text-teal-400/70 font-medium uppercase tracking-wider">Target</span>
        </div>

        {/* Competitors grid */}
        <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {competitors.map((comp, idx) => {
            const colors = threatColors[comp.threatLevel] || threatColors.medium;
            return (
              <div
                key={idx}
                className={`rounded-xl border ${colors.border} ${colors.bg} p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-ink">{comp.name}</span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${colors.text}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />
                    {comp.threatLevel}
                  </span>
                </div>
                <p className="text-xs text-muted/80 leading-relaxed font-light">{comp.relationship}</p>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-[10px] text-muted/60">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-400" /> High Threat</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> Medium Threat</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Low Threat</span>
        </div>
      </div>
    </CollapsibleSection>
  );
}
