"use client";

import { FormEvent, useRef, useState } from "react";
import { ResearchTimeline } from "@/components/ResearchTimeline";
import { AgentState } from "@/lib/graph/state";

export default function Home() {
  const [companyName, setCompanyName] = useState("");
  const [state, setState] = useState<AgentState | null>(null);
  const [error, setError] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function startResearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const company = companyName.trim();
    if (!company || isRunning) return;

    eventSourceRef.current?.close();
    setState(null);
    setError("");
    setIsRunning(true);

    const source = new EventSource(`/api/research?company=${encodeURIComponent(company)}`);
    eventSourceRef.current = source;

    source.addEventListener("stage", (message) => {
      setState(JSON.parse((message as MessageEvent).data) as AgentState);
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-5 py-10 md:py-16">
      <header className="flex flex-col gap-3 border-b border-white/10 pb-8">
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-teal-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-teal-400">
          <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
          LangGraph Multi-Agent Orchestrator
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between mt-2">
          <div>
            <h1 className="bg-gradient-to-r from-ink via-ink/90 to-teal-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
              AI Investment Agent
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted/90 font-light">
              Submit any public or private entity to trigger a transparent multi-node debate. The orchestrator conducts live searches, aggregates evidence, builds opposing cases, and delivers an adjudicated verdict.
            </p>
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
              onClick={() => setCompanyName(item.name)}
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
