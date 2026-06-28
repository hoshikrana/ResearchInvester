"use client";

import { AgentState, ResearchItem } from "@/lib/graph/state";
import { CollapsibleSection } from "@/components/CollapsibleSection";

function QualityBadge({ score }: { score: number }) {
  const color = score >= 0.7 ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
    : score >= 0.3 ? "bg-amber-500/15 text-amber-400 border-amber-500/20"
    : "bg-rose-500/15 text-rose-400 border-rose-500/20";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${color}`}>
      {(score * 100).toFixed(0)}%
    </span>
  );
}

function getDomain(url: string): string {
  try { return new URL(url).hostname.replace("www.", ""); } catch { return url; }
}

const categoryLabels: Record<string, string> = {
  overview: "Business Overview",
  recentNews: "Recent News & Catalysts",
  financials: "Financial Results",
  competitors: "Competitors & Market Position"
};

export function SourcesPanel({ state }: { state: AgentState }) {
  const hasResearch = Object.values(state.rawResearch).some((items) => items.length > 0);
  if (!hasResearch) return null;

  const totalItems = Object.values(state.rawResearch).reduce((sum, items) => sum + items.length, 0);
  const filteredCount = state.dataQuality.filteredCount;

  return (
    <CollapsibleSection title={`Sources & References (${totalItems} found, ${filteredCount} filtered)`}>
      <div className="space-y-4">
        {Object.entries(state.rawResearch).map(([category, rawItems]) => {
          const items = rawItems as ResearchItem[];
          return (
            <div key={category}>
              <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-400/80 mb-2">
                {categoryLabels[category] || category} ({items.length})
              </h4>
              {items.length === 0 ? (
                <p className="text-xs text-muted/60 italic">No results returned for this search.</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.015] p-3 text-xs transition-all duration-200 hover:bg-white/[0.03]">
                      <QualityBadge score={item.qualityScore} />
                      <div className="flex-1 min-w-0">
                        <p className="text-ink/90 leading-relaxed font-light line-clamp-2">{item.text}</p>
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-teal-400/70 hover:text-teal-400 transition-colors"
                        >
                          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
                          </svg>
                          {getDomain(item.sourceUrl)}
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </CollapsibleSection>
  );
}
