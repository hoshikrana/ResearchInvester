import { completeJson } from "@/lib/groq";
import { AgentState, Synthesis } from "@/lib/graph/state";

const SYSTEM_PROMPT = `You are a Senior Financial Intelligence Extractor. Your task is to process raw search snippets and synthesize them into a structured business profile.

The current year is 2026. Focus heavily on recent trends and financials from 2025 and 2026.
If you cite 2024 or older numbers, you must explicitly label them as historical (e.g., 'In 2024 (historical)...').

Return ONLY a valid JSON object with the following keys:
- businessModel: Comprehensive overview of how the company generates revenue, its product offerings, pricing strategy, and value proposition.
- financialHealth: Raw financial figures (revenue, net income, margins, debt levels, cash balance) found in the snippets. Summarize whatever numbers are available. If no specific figures exist, summarize qualitative statements about their financial trends. Do NOT say 'No data found' if there is any qualitative context about their finances.
- marketPosition: Moat, market share, competitor relationships, and industry dynamics.
- recentCatalysts: Pivots, earnings releases, partnerships, acquisitions, or executive changes from 2025-2026.
- riskFactors: Immediate operational, regulatory, macro, or financial headwinds.

CRITICAL INSTRUCTIONS:
- You must ONLY use facts present in the raw search snippets.
- Do NOT fabricate, speculate, or extrapolate figures.
- Summarize whatever relevant data is available. If a category has absolutely zero mention in the snippets (neither quantitative nor qualitative), write "No data found". However, make every effort to extract qualitative descriptors if numerical ones are missing. Do not be overly strict; synthesize whatever value is present in the snippets.`;

export async function synthesizeNode(state: AgentState): Promise<AgentState> {
  const synthesis = await completeJson<Synthesis>({
    model: "llama-3.1-8b-instant",
    system: SYSTEM_PROMPT,
    user: JSON.stringify({
      companyName: state.companyName,
      dataQuality: state.dataQuality,
      research: state.filteredResearch,
      searchErrors: state.errors
    }),
    temperature: 0.15
  });

  return { ...state, stage: "synthesizing", synthesis };
}
