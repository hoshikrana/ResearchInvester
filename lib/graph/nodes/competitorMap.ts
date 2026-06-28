import { completeJson } from "@/lib/groq";
import { AgentState, CompetitorAnalysis } from "@/lib/graph/state";

const SYSTEM_PROMPT = `You are a competitive intelligence analyst. Given the synthesis of a company's business, extract up to 5 key competitors. For each, provide: name, a brief relationship description (e.g., 'Direct competitor in cloud infrastructure'), and threatLevel ('high', 'medium', or 'low'). Return JSON: {competitors: [{name, relationship, threatLevel}]}. Only include competitors explicitly mentioned or strongly implied in the data. If no competitors are identified, return {competitors: []}.`;

/**
 * Extracts structured competitor data from the synthesis using a cheap, fast model.
 * Runs in parallel with bull/bear case nodes since it only depends on synthesis.
 */
export async function competitorMapNode(state: AgentState): Promise<CompetitorAnalysis> {
  const userPrompt = [
    `Company: ${state.companyName}`,
    "",
    "=== Market Position ===",
    state.synthesis.marketPosition,
    "",
    "=== Risk Factors ===",
    state.synthesis.riskFactors
  ].join("\n");

  return completeJson<CompetitorAnalysis>({
    model: "llama-3.1-8b-instant",
    system: SYSTEM_PROMPT,
    user: userPrompt,
    temperature: 0.2
  });
}
