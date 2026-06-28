import { AgentState } from "@/lib/graph/state";
import { searchCompany } from "@/lib/tavily";

const year = new Date().getFullYear();

const queries = {
  overview: (company: string) => `${company} business overview profile`,
  recentNews: (company: string) => `${company} recent news catalysts ${year}`,
  financials: (company: string) => `${company} latest financial results revenue TTM ${year}`,
  competitors: (company: string) => `${company} competitors market position`
} as const;

export async function researchNode(state: AgentState): Promise<AgentState> {
  const next: AgentState = { ...state, stage: "researching", errors: [...state.errors] };

  const entries = await Promise.all(
    Object.entries(queries).map(async ([bucket, buildQuery]) => {
      try {
        const results = await searchCompany(state.companyName, buildQuery(state.companyName));
        return [bucket, results] as const;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown Tavily error";
        next.errors.push(`${bucket} search failed: ${message}`);
        return [bucket, []] as const;
      }
    })
  );

  return {
    ...next,
    rawResearch: {
      ...next.rawResearch,
      ...Object.fromEntries(entries)
    }
  };
}
