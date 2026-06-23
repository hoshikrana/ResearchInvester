import { completeJson } from "@/lib/groq";
import { AgentState, Verdict } from "@/lib/graph/state";

export async function adjudicatorNode(state: AgentState, temperature = 0.2): Promise<Verdict> {
  return completeJson<Verdict>({
    model: "llama-3.3-70b-versatile",
    system:
      "You are a highly conservative, skeptical Chief Investment Officer chairing the investment committee. Return only JSON with decision, topReasons, topRisks, reasoning. decision must be INVEST, PASS, or WATCH. Your absolute priority is capital preservation: do not recommend INVEST if the Bear Case presents severe, unmitigated financial headwinds (such as negative profit margins, declining revenues, or net losses). Review the analyst arguments carefully. If risks are high or the decision is close, you must default to WATCH or PASS. If dataQuality.sufficientData is false, you must select WATCH.",
    user: JSON.stringify({
      companyName: state.companyName,
      synthesis: state.synthesis,
      dataQuality: state.dataQuality,
      bullCase: state.bullCase,
      bearCase: state.bearCase
    }),
    temperature
  });
}
