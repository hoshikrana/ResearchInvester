import { completeJson } from "@/lib/groq";
import { AgentState, Synthesis } from "@/lib/graph/state";

export async function synthesizeNode(state: AgentState): Promise<AgentState> {
  const synthesis = await completeJson<Synthesis>({
    model: "llama-3.1-8b-instant",
    system:
      "You are an investment research extraction engine. The current year is 2026. Return only valid JSON with keys businessModel, financialHealth, marketPosition, recentCatalysts, riskFactors. Focus heavily on the most recent trends and financials from 2025 and 2026. If you cite 2024 or older numbers, you must explicitly label them as historical (e.g., 'In 2024 (historical)...'). Use only the provided search results. If information is not available, write 'No data found' and do not fabricate.",
    user: JSON.stringify({
      companyName: state.companyName,
      dataQuality: state.dataQuality,
      research: state.filteredResearch,
      searchErrors: state.errors
    }),
    temperature: 0.1
  });

  return { ...state, stage: "synthesizing", synthesis };
}
