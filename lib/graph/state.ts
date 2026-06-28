export type Stage =
  | "idle"
  | "researching"
  | "checking_data_quality"
  | "synthesizing"
  | "bull_case"
  | "bear_case"
  | "deciding"
  | "evaluating"
  | "done"
  | "error";

export interface ResearchItem {
  text: string;
  sourceUrl: string;
  qualityScore: number;
}

export interface RawResearch {
  overview: ResearchItem[];
  recentNews: ResearchItem[];
  financials: ResearchItem[];
  competitors: ResearchItem[];
}

export interface DataQuality {
  sufficientData: boolean;
  filteredCount: number;
  notes: string;
}

export interface Synthesis {
  businessModel: string;
  financialHealth: string;
  marketPosition: string;
  recentCatalysts: string;
  riskFactors: string;
}

export interface CaseArgument {
  argument: string;
  citedFacts: string[];
}

export interface Verdict {
  decision: "INVEST" | "PASS" | "WATCH";
  topReasons: string[];
  topRisks: string[];
  reasoning: string;
}

export interface Evaluation {
  selfConsistency: {
    runsAgree: number;
    totalRuns: number;
    decisions: Verdict["decision"][];
    personaDecisions?: Record<string, Verdict["decision"]>;
  };
  judgeScore: {
    reasoningQuality: number;
    groundedness: number;
    notes: string;
  };
}

export type CompetitorAnalysis = {
  competitors: Array<{
    name: string;
    relationship: string;
    threatLevel: "high" | "medium" | "low";
  }>;
};

export interface AgentState {
  companyName: string;
  rawResearch: RawResearch;
  filteredResearch: RawResearch;
  dataQuality: DataQuality;
  synthesis: Synthesis;
  bullCase: CaseArgument;
  bearCase: CaseArgument;
  verdict: Verdict;
  evaluation: Evaluation;
  competitorAnalysis?: CompetitorAnalysis;
  stage: Stage;
  errors: string[];
}

export const emptyRawResearch = (): RawResearch => ({
  overview: [],
  recentNews: [],
  financials: [],
  competitors: []
});

export const emptyState = (companyName: string): AgentState => ({
  companyName,
  rawResearch: emptyRawResearch(),
  filteredResearch: emptyRawResearch(),
  dataQuality: {
    sufficientData: true,
    filteredCount: 0,
    notes: "Data quality has not been checked yet."
  },
  synthesis: {
    businessModel: "",
    financialHealth: "",
    marketPosition: "",
    recentCatalysts: "",
    riskFactors: ""
  },
  bullCase: { argument: "", citedFacts: [] },
  bearCase: { argument: "", citedFacts: [] },
  verdict: {
    decision: "WATCH",
    topReasons: [],
    topRisks: [],
    reasoning: ""
  },
  evaluation: {
    selfConsistency: { runsAgree: 0, totalRuns: 0, decisions: [] },
    judgeScore: { reasoningQuality: 0, groundedness: 0, notes: "" }
  },
  stage: "idle",
  errors: []
});

export const rawResearchBuckets: Array<keyof RawResearch> = [
  "overview",
  "recentNews",
  "financials",
  "competitors"
];
