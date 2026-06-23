import { completeJson } from "@/lib/groq";
import { AgentState, Evaluation } from "@/lib/graph/state";

export async function judgeNode(state: AgentState): Promise<Evaluation["judgeScore"]> {
  return completeJson<Evaluation["judgeScore"]>({
    model: "llama-3.3-70b-versatile",
    system:
      "You are an LLM-as-judge evaluator. Grade the reasoning, not the investment outcome. Return only JSON with reasoningQuality number 0-10, groundedness number 0-10, and notes string.",
    user: JSON.stringify({
      companyName: state.companyName,
      synthesis: state.synthesis,
      bullCase: state.bullCase,
      bearCase: state.bearCase,
      verdict: state.verdict
    }),
    temperature: 0.1
  });
}
