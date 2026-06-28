import { TtlCache, normalizeCompanyKey } from "@/lib/cache";
import { adjudicatorNode } from "@/lib/graph/nodes/adjudicator";
import { bearCaseNode } from "@/lib/graph/nodes/bearCase";
import { bullCaseNode } from "@/lib/graph/nodes/bullCase";
import { competitorMapNode } from "@/lib/graph/nodes/competitorMap";
import { judgeNode } from "@/lib/graph/nodes/judge";
import { qualityGateNode } from "@/lib/graph/nodes/qualityGate";
import { researchNode } from "@/lib/graph/nodes/research";
import { selfConsistencyNode } from "@/lib/graph/nodes/selfConsistency";
import { synthesizeNode } from "@/lib/graph/nodes/synthesize";
import { AgentState, emptyState, Stage } from "@/lib/graph/state";

/**
 * ARCHITECTURE DECISION: Manual Orchestration vs LangGraph Compiled Graph
 *
 * This file manually orchestrates the pipeline nodes rather than using
 * LangGraph's compiled graph execution (.compile().stream()). This is a
 * deliberate choice for three reasons:
 *
 * 1. SSE STREAMING CONTROL: Manual orchestration lets us yield custom
 *    AgentState snapshots at exactly the right moments, giving the frontend
 *    fine-grained stage updates. LangGraph's .stream() emits per-node but
 *    doesn't allow custom intermediate yields.
 *
 * 2. TRUE PARALLEL EXECUTION: LangGraph edges are sequential by definition.
 *    Our pipeline needs true Promise.all parallelism for:
 *    - bull_case + bear_case + competitorMap (all depend only on synthesis)
 *    - selfConsistency + judge (both depend only on verdict)
 *    Manual orchestration makes this trivial with Promise.all.
 *
 * 3. CACHE REPLAY: When serving cached results, we replay the SSE timeline
 *    with artificial delays to maintain consistent UX. This replay logic
 *    is natural in a generator function but awkward in a compiled graph.
 */

const resultCache = new TtlCache<AgentState>(60 * 60 * 1000, 50);

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function* runResearchGraph(companyName: string): AsyncGenerator<AgentState> {
  const normalized = normalizeCompanyKey(companyName);
  const cached = resultCache.get(normalized);

  if (cached) {
    const replayStages: Stage[] = [
      "researching",
      "checking_data_quality",
      "synthesizing",
      "bull_case",
      "bear_case",
      "deciding",
      "evaluating",
      "done"
    ];
    for (const stage of replayStages) {
      await delay(250);
      yield { ...cached, stage };
    }
    return;
  }

  let state = emptyState(companyName);

  state = await researchNode(state);
  yield state;

  state = await qualityGateNode(state);
  yield state;

  state = await synthesizeNode(state);
  yield state;

  // Bull case, bear case, and competitor map all depend only on synthesis —
  // run them in parallel for pure latency reduction (I/O-bound, not CPU-bound).
  const [bullCase, bearCase, competitorAnalysis] = await Promise.all([
    bullCaseNode(state),
    bearCaseNode(state),
    competitorMapNode(state)
  ]);
  state = { ...state, bullCase, bearCase, competitorAnalysis, stage: "bear_case" };
  yield { ...state, stage: "bull_case" };
  yield state;

  const verdict = await adjudicatorNode(state);
  state = { ...state, verdict, stage: "deciding" };
  yield state;

  // Self-consistency and judge are independent evaluations —
  // run in parallel since neither depends on the other's output.
  const [selfConsistency, judgeScore] = await Promise.all([
    selfConsistencyNode(state),
    judgeNode(state)
  ]);
  state = {
    ...state,
    evaluation: { selfConsistency, judgeScore },
    stage: "evaluating"
  };
  yield state;

  state = { ...state, stage: "done" };
  resultCache.set(normalized, state);
  yield state;
}
