import { AgentState } from "@/lib/graph/state";
import { CollapsibleSection } from "@/components/CollapsibleSection";

const badgeClasses = {
  INVEST: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.15)]",
  PASS: "border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.15)]",
  WATCH: "border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]"
};

const glowShadowClasses = {
  INVEST: "shadow-emerald-500/5 border-emerald-500/10",
  PASS: "shadow-rose-500/5 border-rose-500/10",
  WATCH: "shadow-amber-500/5 border-amber-500/10"
};

function renderTextDefensively(item: unknown): string {
  if (!item) return "";
  if (typeof item === "string") return item;
  if (typeof item === "object") {
    const obj = item as Record<string, unknown>;
    const textVal = obj.reason || obj.risk || obj.text || obj.fact || JSON.stringify(item);
    return String(textVal);
  }
  return String(item);
}

export function VerdictCard({ state }: { state: AgentState }) {
  const verdict = state.verdict;
  const hasVerdict = Boolean(verdict.reasoning);
  if (!hasVerdict) return null;

  const decision = verdict.decision;
  const glowShadow = glowShadowClasses[decision] || "shadow-black/30 border-white/10";

  const runsAgree = state.evaluation.selfConsistency.runsAgree;
  const totalRuns = state.evaluation.selfConsistency.totalRuns || 5;
  const isDivided = runsAgree > 0 && (runsAgree / totalRuns) <= 0.6;

  return (
    <section className={`rounded-2xl border bg-panel/90 p-6 shadow-2xl transition-all duration-500 ${glowShadow}`}>
      {!state.dataQuality.sufficientData ? (
        <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-950/10 px-4 py-3 text-sm text-amber-200 backdrop-blur-sm flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 stroke-amber-400" viewBox="0 0 24 24" fill="none" strokeWidth="2">
            <path d="M10.29 3.86 8 18a1 1 0 0 1-.89 1.44H4.6a1 1 0 0 1-.89-1.44l8-18a1 1 0 0 1 1.78 0z" />
          </svg>
          <span>Limited public data available. Treat this verdict with extra caution.</span>
        </div>
      ) : null}

      {isDivided ? (
        <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-950/10 px-4 py-3 text-sm text-amber-200 backdrop-blur-sm flex items-center gap-3">
          <svg className="h-5 w-5 shrink-0 stroke-amber-400" viewBox="0 0 24 24" fill="none" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>
            <strong>Divided Committee:</strong> The adjudicator consensus is split ({runsAgree}/{totalRuns} runs agree). The thesis is borderline—review the risks extra carefully before deciding.
          </span>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-white/10 pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-400/90">Investment Committee Verdict</span>
          <h2 className="mt-1.5 text-3xl font-bold text-ink tracking-tight">{state.companyName}</h2>
        </div>
        <span className={`w-fit rounded-full border px-5 py-2.5 text-sm font-bold tracking-wider ${badgeClasses[decision]}`}>
          {decision}
        </span>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Reasons column */}
        <div className="rounded-xl bg-white/[0.01] border border-white/5 p-4">
          <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2 text-emerald-400">
            <svg className="h-4 w-4 stroke-emerald-400" viewBox="0 0 24 24" fill="none" strokeWidth="2.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            Key Catalysts & Reasons
          </h3>
          <ul className="mt-3 space-y-3">
            {verdict.topReasons.slice(0, 3).map((reason, idx) => (
              <li key={idx} className="flex gap-2.5 text-sm text-muted/95 leading-relaxed font-light">
                <span className="text-emerald-400 mt-1 select-none font-bold">✓</span>
                <span>{renderTextDefensively(reason)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Risks column */}
        <div className="rounded-xl bg-white/[0.01] border border-white/5 p-4">
          <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2 text-rose-400">
            <svg className="h-4 w-4 stroke-rose-400" viewBox="0 0 24 24" fill="none" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Critical Risks & Headwinds
          </h3>
          <ul className="mt-3 space-y-3">
            {verdict.topRisks.slice(0, 3).map((risk, idx) => (
              <li key={idx} className="flex gap-2.5 text-sm text-muted/95 leading-relaxed font-light">
                <span className="text-rose-400 mt-1 select-none font-bold">⚠</span>
                <span>{renderTextDefensively(risk)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Verification Metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Metric
          label="Agreement Rate"
          value={`${state.evaluation.selfConsistency.runsAgree}/${state.evaluation.selfConsistency.totalRuns || 5}`}
          description="Self-consistency across 5 independent runs"
        />
        <Metric
          label="Reasoning Quality"
          value={`${state.evaluation.judgeScore.reasoningQuality || 0}/10`}
          description="Graded by Llama-3.3-70B reasoning judge"
        />
        <Metric
          label="Fact Groundedness"
          value={`${state.evaluation.judgeScore.groundedness || 0}/10`}
          description="Verification of claims back to sources"
        />
      </div>

      <div className="mt-6">
        <CollapsibleSection title="Detailed Adjudication Report" defaultOpen>
          <p className="text-sm leading-relaxed text-muted/95 font-light whitespace-pre-line">
            {verdict.reasoning}
          </p>
          {state.evaluation.judgeScore.notes && (
            <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.015] p-3 text-xs text-muted/80 leading-relaxed">
              <span className="font-semibold text-teal-400 block mb-1">Judge Evaluator Notes</span>
              {state.evaluation.judgeScore.notes}
            </div>
          )}
        </CollapsibleSection>
      </div>
    </section>
  );
}

function Metric({ label, value, description }: { label: string; value: string; description: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 transition-all duration-300 hover:bg-white/[0.03]">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold text-ink tracking-tight">{value}</div>
      <div className="mt-1.5 text-[10px] text-muted/70 leading-normal">{description}</div>
    </div>
  );
}
