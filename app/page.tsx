"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ResearchTimeline } from "@/components/ResearchTimeline";
import { AgentState } from "@/lib/graph/state";
import { getHistory, addToHistory, clearHistory, HistoryEntry } from "@/lib/historyStore";

const decisionBadge: Record<string, string> = {
  INVEST: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  PASS: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  WATCH: "border-amber-500/30 bg-amber-500/10 text-amber-400"
};

export default function Home() {
  const [companyName, setCompanyName] = useState("");
  const [state, setState] = useState<AgentState | null>(null);
  const [error, setError] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHistoryList(getHistory());
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  // Close history menu if user clicks outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowHistory(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function runResearchForCompany(company: string) {
    eventSourceRef.current?.close();
    setState(null);
    setError("");
    setIsRunning(true);

    const source = new EventSource(`/api/research?company=${encodeURIComponent(company)}`);
    eventSourceRef.current = source;

    source.addEventListener("stage", (message) => {
      const newState = JSON.parse((message as MessageEvent).data) as AgentState;
      setState(newState);
      if (newState.stage === "done") {
        const agreementRate = `${newState.evaluation.selfConsistency.runsAgree}/${newState.evaluation.selfConsistency.totalRuns || 5}`;
        addToHistory({
          companyName: newState.companyName,
          decision: newState.verdict.decision,
          date: new Date().toLocaleDateString(),
          agreementRate,
          reasoningQuality: newState.evaluation.judgeScore.reasoningQuality,
          groundedness: newState.evaluation.judgeScore.groundedness
        });
        setHistoryList(getHistory());
      }
    });

    source.addEventListener("complete", () => {
      setIsRunning(false);
      source.close();
    });

    source.addEventListener("error", (message) => {
      setIsRunning(false);
      if ((message as MessageEvent).data) {
        const payload = JSON.parse((message as MessageEvent).data) as { message?: string };
        setError(payload.message ?? "Research failed.");
      } else {
        setError("The research stream disconnected.");
      }
      source.close();
    });
  }

  function startResearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const company = companyName.trim();
    if (!company || isRunning) return;
    runResearchForCompany(company);
  }

  function handleSelectHistory(name: string) {
    if (isRunning) return;
    setCompanyName(name);
    runResearchForCompany(name);
  }

  function handleClearHistory() {
    clearHistory();
    setHistoryList([]);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-5 py-10 md:py-16">
      <header className="flex flex-col gap-3 border-b border-white/10 pb-8">
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-teal-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-teal-400">
          <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
          LangGraph Multi-Agent Orchestrator
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mt-2">
          <div className="flex-1">
            <h1 className="bg-gradient-to-r from-ink via-ink/90 to-teal-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
              AI Investment Agent
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted/90 font-light">
              Submit any public or private entity to trigger a transparent multi-node debate. The orchestrator conducts live searches, aggregates evidence, builds opposing cases, and delivers an adjudicated verdict.
            </p>
          </div>
          
          {/* History menu toggle (three dots / menu vertical) */}
          <div className="relative self-start mt-2 md:mt-0" ref={dropdownRef}>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.02] text-muted hover:border-teal-500/30 hover:bg-teal-500/5 hover:text-teal-400 transition-all duration-300 active:scale-95"
              title="Toggle Research History"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                <circle cx="12" cy="5" r="1.5" fill="currentColor" />
                <circle cx="12" cy="19" r="1.5" fill="currentColor" />
              </svg>
            </button>

            {showHistory && (
              <div className="absolute right-0 top-14 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-panel/95 p-4 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                    Research History ({historyList.length})
                  </span>
                  {historyList.length > 0 && (
                    <button
                      onClick={handleClearHistory}
                      className="text-[9px] font-semibold text-muted/50 hover:text-rose-400 transition-colors uppercase tracking-wider"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {historyList.length === 0 ? (
                  <p className="text-xs text-muted/50 italic py-4 text-center">No research sessions yet.</p>
                ) : (
                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                    {historyList.map((entry, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          handleSelectHistory(entry.companyName);
                          setShowHistory(false);
                        }}
                        className="w-full text-left flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.015] hover:bg-white/[0.03] hover:border-teal-500/20 p-3 transition-all duration-200 text-xs active:scale-[0.98]"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-semibold text-ink truncate">{entry.companyName}</div>
                          <div className="text-[9px] text-muted/50 mt-0.5">{entry.date} • Vote: {entry.agreementRate}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-bold shrink-0 ${decisionBadge[entry.decision] || decisionBadge.WATCH}`}>
                          {entry.decision}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-3">
        <form onSubmit={startResearch} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel/60 p-4 shadow-xl backdrop-blur-md sm:flex-row">
          <input
            ref={inputRef}
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
            placeholder="Company name, e.g. Microsoft"
            disabled={isRunning}
            className="min-h-12 flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-4 text-sm text-ink outline-none transition-all duration-300 placeholder:text-muted/70 focus:border-teal-500/50 focus:ring-4 focus:ring-teal-500/10 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isRunning}
            className="min-h-12 rounded-xl bg-teal-400 px-8 text-sm font-bold text-slate-950 transition-all duration-300 hover:bg-teal-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 shadow-md shadow-teal-400/10 hover:shadow-teal-400/20"
          >
            {isRunning ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin stroke-slate-950" viewBox="0 0 24 24" fill="none" strokeWidth="3">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                Analyzing...
              </span>
            ) : "Run Analysis"}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3.5 px-2 text-xs">
          <span className="text-muted/70 font-light">Test pipeline paths:</span>
          {[
            { name: "Microsoft", desc: "Well-documented path" },
            { name: "Tesla", desc: "Catalyst heavy" },
            { name: "Solyndra", desc: "Sparse/limited data path" }
          ].map((item) => (
            <button
              key={item.name}
              type="button"
              disabled={isRunning}
              onClick={() => handleSelectHistory(item.name)}
              className="group flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.01] px-3.5 py-1.5 text-muted transition-all duration-300 hover:border-teal-500/30 hover:bg-teal-500/5 hover:text-teal-400 disabled:opacity-50"
              title={item.desc}
            >
              <span>{item.name}</span>
              <span className="text-[10px] text-muted/40 transition-colors group-hover:text-teal-500/50">({item.desc})</span>
            </button>
          ))}
        </div>
      </div>

      <ResearchTimeline state={state} error={error} onLaunchClick={() => inputRef.current?.focus()} />
    </main>
  );
}
