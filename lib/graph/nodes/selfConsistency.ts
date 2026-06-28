import { adjudicatorNode } from "@/lib/graph/nodes/adjudicator";
import { AgentState, Evaluation, Verdict } from "@/lib/graph/state";

const ALTERNATIVE_PERSONAS = [
  "VC Growth Partner",
  "Fixed-Income Value Analyst",
  "Macro & Regulatory Strategist",
  "Contrarian Risk-Reward Specialist"
];

export async function selfConsistencyNode(state: AgentState): Promise<Evaluation["selfConsistency"]> {
  // Run the alternative personas in parallel with a slightly higher temperature (0.75) to allow creative, expert-specific arguments.
  const reruns = await Promise.all(
    ALTERNATIVE_PERSONAS.map((persona) => adjudicatorNode(state, 0.75, persona))
  );

  const decisions: Verdict["decision"][] = [
    state.verdict.decision, // This was the Skeptical CIO main run
    ...reruns.map((run) => run.decision)
  ];

  const personaDecisions: Record<string, Verdict["decision"]> = {
    "Skeptical CIO": state.verdict.decision,
    "VC Growth Partner": reruns[0].decision,
    "Fixed-Income Value Analyst": reruns[1].decision,
    "Macro & Regulatory Strategist": reruns[2].decision,
    "Contrarian Risk-Reward Specialist": reruns[3].decision
  };

  const counts = decisions.reduce<Record<string, number>>((acc, decision) => {
    acc[decision] = (acc[decision] ?? 0) + 1;
    return acc;
  }, {});

  const runsAgree = Math.max(...Object.values(counts));

  return {
    decisions,
    runsAgree,
    totalRuns: decisions.length,
    personaDecisions
  };
}
