import { AgentState, rawResearchBuckets } from "@/lib/graph/state";

const QUALITY_THRESHOLD = 0.2;
const MAX_WORD_BUDGET = 1600;

export async function qualityGateNode(state: AgentState): Promise<AgentState> {
  let total = 0;
  let filteredCount = 0;
  const filteredTemp = {
    overview: [] as typeof state.rawResearch.overview,
    recentNews: [] as typeof state.rawResearch.recentNews,
    financials: [] as typeof state.rawResearch.financials,
    competitors: [] as typeof state.rawResearch.competitors
  };

  // 1. Filter out low-quality items
  for (const bucket of rawResearchBuckets) {
    const items = state.rawResearch[bucket];
    total += items.length;
    filteredTemp[bucket] = items.filter((item) => {
      const keep = item.qualityScore >= QUALITY_THRESHOLD;
      if (!keep) filteredCount += 1;
      return keep;
    });
  }

  // 2. Greedily budget remaining items by qualityScore to stay under Groq TPM limit
  const allFilteredItems: Array<{
    bucket: keyof typeof filteredTemp;
    text: string;
    sourceUrl: string;
    qualityScore: number;
  }> = [];

  for (const bucket of rawResearchBuckets) {
    for (const item of filteredTemp[bucket]) {
      allFilteredItems.push({ bucket, ...item });
    }
  }

  // Sort highest quality first
  allFilteredItems.sort((a, b) => b.qualityScore - a.qualityScore);

  const filteredResearch = {
    overview: [] as typeof state.rawResearch.overview,
    recentNews: [] as typeof state.rawResearch.recentNews,
    financials: [] as typeof state.rawResearch.financials,
    competitors: [] as typeof state.rawResearch.competitors
  };

  let currentWords = 0;
  let budgetOmittedCount = 0;

  for (const item of allFilteredItems) {
    const wordCount = item.text.trim().split(/\s+/).filter(Boolean).length;
    if (currentWords + wordCount <= MAX_WORD_BUDGET) {
      filteredResearch[item.bucket].push({
        text: item.text,
        sourceUrl: item.sourceUrl,
        qualityScore: item.qualityScore
      });
      currentWords += wordCount;
    } else {
      budgetOmittedCount += 1;
    }
  }

  const sufficientData = total > 0 && filteredCount <= total / 2;
  
  let notes = total === 0
    ? "No usable search results were returned."
    : sufficientData
      ? `${filteredCount} of ${total} results were filtered below quality threshold ${QUALITY_THRESHOLD}.`
      : `Public data is thin: ${filteredCount} of ${total} results were filtered below quality threshold ${QUALITY_THRESHOLD}.`;

  if (budgetOmittedCount > 0) {
    notes += ` Omitted ${budgetOmittedCount} lower-priority results to fit rate limits (${currentWords} words processed).`;
  }

  return {
    ...state,
    stage: "checking_data_quality",
    filteredResearch,
    dataQuality: { sufficientData, filteredCount, notes }
  };
}
