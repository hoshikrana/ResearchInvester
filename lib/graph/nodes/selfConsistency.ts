import { adjudicatorNode } from "@/lib/graph/nodes/adjudicator";
import { AgentState, Evaluation, Verdict } from "@/lib/graph/state";

const ADDITIONAL_RUNS = 4;

export async function selfConsistencyNode(state: AgentState): Promise<Evaluation["selfConsistency"]> {
  const reruns = await Promise.all(
    Array.from({ length: ADDITIONAL_RUNS }, () => adjudicatorNode(state, 0.85))
  );
  const decisions: Verdict["decision"][] = [state.verdict.decision, ...reruns.map((run) => run.decision)];
  const counts = decisions.reduce<Record<string, number>>((acc, decision) => {
    acc[decision] = (acc[decision] ?? 0) + 1;
    return acc;
  }, {});
  const runsAgree = Math.max(...Object.values(counts));

  return { decisions, runsAgree, totalRuns: decisions.length };
}
