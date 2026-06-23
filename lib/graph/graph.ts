import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { TtlCache, normalizeCompanyKey } from "@/lib/cache";
import { adjudicatorNode } from "@/lib/graph/nodes/adjudicator";
import { bearCaseNode } from "@/lib/graph/nodes/bearCase";
import { bullCaseNode } from "@/lib/graph/nodes/bullCase";
import { judgeNode } from "@/lib/graph/nodes/judge";
import { qualityGateNode } from "@/lib/graph/nodes/qualityGate";
import { researchNode } from "@/lib/graph/nodes/research";
import { selfConsistencyNode } from "@/lib/graph/nodes/selfConsistency";
import { synthesizeNode } from "@/lib/graph/nodes/synthesize";
import {
  AgentState,
  CaseArgument,
  DataQuality,
  emptyRawResearch,
  emptyState,
  Evaluation,
  RawResearch,
  Stage,
  Synthesis,
  Verdict
} from "@/lib/graph/state";

const resultCache = new TtlCache<AgentState>(60 * 60 * 1000, 50);

const replace = <T>(_: T, update: T) => update;

const StateAnnotation = Annotation.Root({
  companyName: Annotation<string>({ reducer: replace, default: () => "" }),
  rawResearch: Annotation<RawResearch>({ reducer: replace, default: emptyRawResearch }),
  filteredResearch: Annotation<RawResearch>({ reducer: replace, default: emptyRawResearch }),
  dataQuality: Annotation<DataQuality>({
    reducer: replace,
    default: () => ({
      sufficientData: true,
      filteredCount: 0,
      notes: ""
    })
  }),
  synthesis: Annotation<Synthesis>({
    reducer: replace,
    default: () => ({
      businessModel: "",
      financialHealth: "",
      marketPosition: "",
      recentCatalysts: "",
      riskFactors: ""
    })
  }),
  bullCase: Annotation<CaseArgument>({
    reducer: replace,
    default: () => ({ argument: "", citedFacts: [] })
  }),
  bearCase: Annotation<CaseArgument>({
    reducer: replace,
    default: () => ({ argument: "", citedFacts: [] })
  }),
  verdict: Annotation<Verdict>({
    reducer: replace,
    default: () => ({
      decision: "WATCH",
      topReasons: [],
      topRisks: [],
      reasoning: ""
    })
  }),
  evaluation: Annotation<Evaluation>({
    reducer: replace,
    default: () => ({
      selfConsistency: { runsAgree: 0, totalRuns: 0, decisions: [] },
      judgeScore: { reasoningQuality: 0, groundedness: 0, notes: "" }
    })
  }),
  stage: Annotation<Stage>({ reducer: replace, default: () => "idle" }),
  errors: Annotation<string[]>({ reducer: replace, default: () => [] })
});

export function createResearchGraph() {
  return new StateGraph(StateAnnotation)
    .addNode("research_node", researchNode)
    .addNode("quality_gate_node", qualityGateNode)
    .addNode("synthesize_node", synthesizeNode)
    .addNode("bull_case_node", async (state: AgentState) => ({
      ...state,
      bullCase: await bullCaseNode(state),
      stage: "bull_case" as Stage
    }))
    .addNode("bear_case_node", async (state: AgentState) => ({
      ...state,
      bearCase: await bearCaseNode(state),
      stage: "bear_case" as Stage
    }))
    .addNode("adjudicator_node", async (state: AgentState) => ({
      ...state,
      verdict: await adjudicatorNode(state),
      stage: "deciding" as Stage
    }))
    .addNode("self_consistency_node", async (state: AgentState) => ({
      ...state,
      evaluation: {
        ...state.evaluation,
        selfConsistency: await selfConsistencyNode(state)
      },
      stage: "evaluating" as Stage
    }))
    .addNode("judge_node", async (state: AgentState) => ({
      ...state,
      evaluation: {
        ...state.evaluation,
        judgeScore: await judgeNode(state)
      },
      stage: "evaluating" as Stage
    }))
    .addEdge(START, "research_node")
    .addEdge("research_node", "quality_gate_node")
    .addEdge("quality_gate_node", "synthesize_node")
    .addEdge("synthesize_node", "bull_case_node")
    .addEdge("bull_case_node", "bear_case_node")
    .addEdge("bear_case_node", "adjudicator_node")
    .addEdge("adjudicator_node", "self_consistency_node")
    .addEdge("self_consistency_node", "judge_node")
    .addEdge("judge_node", END);
}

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

  const [bullCase, bearCase] = await Promise.all([bullCaseNode(state), bearCaseNode(state)]);
  state = { ...state, bullCase, bearCase, stage: "bear_case" };
  yield { ...state, stage: "bull_case" };
  yield state;

  const verdict = await adjudicatorNode(state);
  state = { ...state, verdict, stage: "deciding" };
  yield state;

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
