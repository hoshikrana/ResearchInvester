"use client";

import { AgentState, Stage } from "@/lib/graph/state";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { VerdictCard } from "@/components/VerdictCard";
import { PipelineDiagram } from "@/components/PipelineDiagram";
import { CompetitorMap } from "@/components/CompetitorMap";
import { SourcesPanel } from "@/components/SourcesPanel";

const timeline: Array<{ stage: Stage; title: string; desc: string }> = [
  { stage: "researching", title: "Web Researching", desc: "Fires 4 parallel Tavily searches for overview, news, financials, & competitors" },
  { stage: "checking_data_quality", title: "Data Quality Verification", desc: "Filters snippets under quality threshold (0.3) without LLM overhead" },
  { stage: "synthesizing", title: "Synthesis & Extraction", desc: "Compresses filtered research into key investment dimensions (Llama-3.1-8B)" },
  { stage: "bull_case", title: "Bull Case Formulation", desc: "Generates long investment thesis and cites supporting evidence (Llama-3.3-70B)" },
  { stage: "bear_case", title: "Bear Case Formulation", desc: "Generates risk thesis and cites opposing evidence (Llama-3.3-70B)" },
  { stage: "deciding", title: "Adjudication Verdict", desc: "Reviews analyst cases to reach INVEST, PASS, or WATCH decision (Llama-3.3-70B)" },
  { stage: "evaluating", title: "Reasoning & Quality Evaluation", desc: "Runs self-consistency check (5x runs) and grades reasoning quality (Llama-3.3-70B)" },
  { stage: "done", title: "Pipeline Finished", desc: "Investment thesis completed and verified" }
];

function getIcon(stage: Stage, active: boolean, complete: boolean) {
  const baseClass = "h-5 w-5 transition-all duration-300";
  const strokeColor = complete ? "stroke-teal-400" : active ? "stroke-amber-400" : "stroke-white/30";
  const fillColor = complete ? "fill-teal-400/10" : active ? "fill-amber-400/10" : "fill-none";

  switch (stage) {
    case "researching":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case "checking_data_quality":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "synthesizing":
      return (
        <svg className={`${baseClass} ${strokeColor} ${fillColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M12 3v18M3 12h18M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0" />
        </svg>
      );
    case "bull_case":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="m3 16 7-7 4 4 7-7M14 6h7v7" />
        </svg>
      );
    case "bear_case":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="m3 8 7 7 4-4 7 7M21 18v-7h-7" />
        </svg>
      );
    case "deciding":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1M18 8h4v8h-4z" />
          <path d="M21 12H15" />
        </svg>
      );
    case "evaluating":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M12 20h9M3 20v-8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v8M10 20V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14" />
        </svg>
      );
    case "done":
      return (
        <svg className={`${baseClass} ${strokeColor}`} viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    default:
      return null;
  }
}

export function ResearchTimeline({
  state,
  error,
  onLaunchClick
}: {
  state: AgentState | null;
  error: string;
  onLaunchClick?: () => void;
}) {
  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 backdrop-blur-md p-5 text-sm text-rose-300 shadow-lg flex items-center gap-3">
        <svg className="h-5 w-5 shrink-0 stroke-rose-400" viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span>{error}</span>
      </div>
    );
  }

  if (!state) {
    return (
      <div
        onClick={onLaunchClick}
        className="cursor-pointer rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center backdrop-blur-sm transition-all duration-300 hover:border-teal-500/35 hover:bg-white/[0.03] active:scale-[0.995] group"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-500/10 text-teal-400 ring-8 ring-teal-500/5 transition-transform duration-300 group-hover:scale-110">
          <svg className="h-6 w-6 stroke-teal-400" viewBox="0 0 24 24" fill="none" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v8M8 12h8" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-ink transition-colors duration-300 group-hover:text-teal-400">Launch a New Session</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          Provide a company name above to invoke the multi-node LangGraph pipeline. You will see every step of the research and reasoning in real time.
        </p>
      </div>
    );
  }

  const activeIndex = Math.max(0, timeline.findIndex((item) => item.stage === state.stage));

  return (
    <div className="space-y-6">
      {/* Pipeline diagram visualization */}
      <PipelineDiagram currentStage={state.stage} />

      {/* Timeline Section */}
      <CollapsibleSection title="Reasoning & Action Process" defaultOpen>
        <div className="relative space-y-6 before:absolute before:left-6 before:top-2 before:bottom-2 before:w-[1px] before:bg-white/10 pt-2">
          {timeline.map((item, index) => {
            const complete = index < activeIndex || state.stage === "done";
            const active = index === activeIndex && state.stage !== "done";
            return (
              <div key={item.stage} className="relative flex items-start gap-4 pl-12 transition-all duration-300">
                <div
                  className={`absolute left-3 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border transition-all duration-500 ${
                    complete
                      ? "border-teal-500 bg-teal-950/80 text-teal-400 ring-4 ring-teal-500/10"
                      : active
                        ? "animate-pulse border-amber-500 bg-amber-950/80 text-amber-400 ring-4 ring-amber-500/20"
                        : "border-white/10 bg-slate-950 text-white/30"
                  }`}
                >
                  {getIcon(item.stage, active, complete)}
                </div>
                <div className="space-y-0.5">
                  <div className={`font-semibold text-sm transition-colors duration-300 ${complete ? "text-ink" : active ? "text-amber-400" : "text-muted"}`}>
                    {item.title}
                  </div>
                  <div className="text-xs text-muted/80">{item.desc}</div>
                  {active ? (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-400 animate-pulse">
                      Processing {state.companyName}...
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* Warnings & Heuristics Indicators */}
      {!state.dataQuality.sufficientData || state.dataQuality.filteredCount > 0 ? (
        <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-4 text-sm text-amber-200 backdrop-blur-sm shadow-md flex gap-3">
          <svg className="h-5 w-5 shrink-0 stroke-amber-400 mt-0.5" viewBox="0 0 24 24" fill="none" strokeWidth="2">
            <path d="m10.29 3.86 8 18a1 1 0 0 1-.89 1.44H4.6a1 1 0 0 1-.89-1.44l8-18a1 1 0 0 1 1.78 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div className="space-y-0.5">
            <div className="font-semibold">Data Quality Warning</div>
            <div className="text-muted">{state.dataQuality.notes}</div>
          </div>
        </div>
      ) : null}

      {/* Intermediate Outputs (Synthesis, Bull/Bear) */}
      {state.synthesis.businessModel ? (
        <div className="space-y-4">
          <CollapsibleSection title="Structured Synthesis (Llama-3.1-8B Extraction)">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FieldCard label="Business Model" value={state.synthesis.businessModel} />
              <FieldCard label="Financial Health" value={state.synthesis.financialHealth} />
              <FieldCard label="Market Position" value={state.synthesis.marketPosition} />
              <FieldCard label="Recent Catalysts" value={state.synthesis.recentCatalysts} />
              <FieldCard label="Key Risk Factors" value={state.synthesis.riskFactors} />
            </div>
          </CollapsibleSection>

          {/* Comparative Analyst Debate Panels */}
          <CollapsibleSection title="Analyst Debates (Bull vs. Bear Theses)" defaultOpen>
            <div className="grid gap-4 md:grid-cols-2 pt-2">
              <div className="rounded-xl border border-teal-500/20 bg-teal-950/5 p-5 backdrop-blur-md shadow-md flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 border-b border-teal-500/20 pb-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-500/10 text-teal-400 text-xs">▲</span>
                    <h3 className="font-bold text-teal-400 text-sm tracking-wide uppercase">Bull Case Analyst Report</h3>
                  </div>
                  <p className="mt-3 text-sm text-ink leading-relaxed font-light">
                    {state.bullCase.argument || "Generating bull case thesis..."}
                  </p>
                </div>
                {state.bullCase.citedFacts && state.bullCase.citedFacts.length > 0 && (
                  <div className="mt-4 border-t border-teal-500/10 pt-3">
                    <div className="text-xs font-semibold text-teal-400/80 mb-2 uppercase tracking-wider">Cited Facts</div>
                    <FactList facts={state.bullCase.citedFacts} badgeClass="bg-teal-500/10 text-teal-300 border-teal-500/20" />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-rose-950/5 p-5 backdrop-blur-md shadow-md flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 border-b border-rose-500/20 pb-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/10 text-rose-400 text-xs">▼</span>
                    <h3 className="font-bold text-rose-400 text-sm tracking-wide uppercase">Bear Case Analyst Report</h3>
                  </div>
                  <p className="mt-3 text-sm text-ink leading-relaxed font-light">
                    {state.bearCase.argument || "Generating bear case thesis..."}
                  </p>
                </div>
                {state.bearCase.citedFacts && state.bearCase.citedFacts.length > 0 && (
                  <div className="mt-4 border-t border-rose-500/10 pt-3">
                    <div className="text-xs font-semibold text-rose-400/80 mb-2 uppercase tracking-wider">Cited Facts</div>
                    <FactList facts={state.bearCase.citedFacts} badgeClass="bg-rose-500/10 text-rose-300 border-rose-500/20" />
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>

          {/* Competitor Map landscape */}
          {state.competitorAnalysis?.competitors && state.competitorAnalysis.competitors.length > 0 && (
            <CompetitorMap companyName={state.companyName} competitors={state.competitorAnalysis.competitors} />
          )}

          {/* Sources & References panel */}
          <SourcesPanel state={state} />
        </div>
      ) : null}

      {/* Adjudication Verdict Card */}
      <VerdictCard state={state} />
    </div>
  );
}

function renderValue(value: unknown): React.ReactNode {
  if (!value) return "No data found";

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return (
        <ul className="list-disc list-inside space-y-1 mt-1 text-xs font-light">
          {value.map((item, idx) => (
            <li key={idx}>{typeof item === "object" ? JSON.stringify(item) : String(item)}</li>
          ))}
        </ul>
      );
    }

    return (
      <div className="space-y-1.5 mt-1 text-xs font-light">
        {Object.entries(value).map(([key, val]) => (
          <div key={key}>
            <span className="font-semibold text-teal-400/80 uppercase text-[9px] tracking-wider block">{key}:</span>
            <span className="text-ink/90 text-xs mt-0.5 block">{typeof val === "object" ? JSON.stringify(val) : String(val)}</span>
          </div>
        ))}
      </div>
    );
  }

  return String(value);
}

function FieldCard({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 hover:bg-white/[0.04] transition-all duration-300">
      <div className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-400/90">{label}</div>
      <div className="mt-2 text-sm text-ink/90 leading-relaxed font-light">{renderValue(value)}</div>
    </div>
  );
}

function FactList({ facts, badgeClass }: { facts: unknown[]; badgeClass: string }) {
  if (!facts || !facts.length) return null;
  return (
    <ul className="space-y-2">
      {facts.map((fact, idx) => {
        let content: React.ReactNode = "";

        if (typeof fact === "string") {
          content = fact;
        } else if (fact && typeof fact === "object") {
          const f = fact as { fact?: string; text?: string; claim?: string; source?: string };
          const textVal = f.fact || f.text || f.claim || JSON.stringify(fact);
          const sourceVal = f.source;
          const isUrl = sourceVal && (sourceVal.startsWith("http") || sourceVal.includes("."));

          content = (
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between w-full">
              <span>{textVal}</span>
              {sourceVal ? (
                isUrl ? (
                  <a
                    href={sourceVal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[9px] uppercase font-semibold tracking-wider text-teal-400 hover:text-teal-300 hover:underline bg-teal-500/10 px-1.5 py-0.5 rounded border border-teal-500/20 w-fit flex items-center gap-1 transition-all"
                  >
                    <span>View Link</span>
                    <svg className="h-2 w-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
                    </svg>
                  </a>
                ) : (
                  <span className="shrink-0 text-[9px] uppercase font-semibold tracking-wider text-teal-400/80 bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/5 w-fit">
                    Source: {sourceVal}
                  </span>
                )
              ) : null}
            </div>
          );
        } else {
          content = String(fact);
        }

        return (
          <li
            key={idx}
            className={`rounded-lg border px-3 py-1.5 text-xs font-light leading-relaxed ${badgeClass}`}
          >
            {content}
          </li>
        );
      })}
    </ul>
  );
}
