import { completeJson } from "@/lib/groq";
import { AgentState, CaseArgument } from "@/lib/graph/state";

export async function bearCaseNode(state: AgentState): Promise<CaseArgument> {
  return completeJson<CaseArgument>({
    model: "llama-3.3-70b-versatile",
    system:
      "You are a venture analyst arguing AGAINST investing in the company. Return only JSON with keys 'argument' and 'citedFacts'. The 'argument' must be a detailed, comprehensive multi-paragraph thesis highlighting risks and headwinds, and the 'citedFacts' must be an array of at least 2-4 specific numeric claims or statements extracted from the synthesis or raw reference that support your thesis. Every claim must trace to the sources. Do not introduce outside knowledge.",
    user: JSON.stringify({
      companyName: state.companyName,
      synthesis: state.synthesis,
      rawReference: state.filteredResearch
    }),
    temperature: 0.25
  });
}
