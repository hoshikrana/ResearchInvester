import { tavily } from "@tavily/core";
import { ResearchItem } from "@/lib/graph/state";
import { TtlCache } from "@/lib/cache";

const searchCache = new TtlCache<ResearchItem[]>(6 * 60 * 60 * 1000, 200);
let tavilyClient: ReturnType<typeof tavily> | null = null;

function getTavilyClient() {
  if (!process.env.TAVILY_API_KEY) {
    throw new Error("Missing TAVILY_API_KEY. Add it to .env.local before running research.");
  }
  if (!tavilyClient) {
    tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY });
  }
  return tavilyClient;
}

function qualityScore(companyName: string, text: string, url: string) {
  const lowerText = text.toLowerCase();
  const lowerCompany = companyName.toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const genericSourcePenalty = /(listicle|top-10|coupon|casino|betting|pinterest|quora|reddit)/i.test(url);

  let score = 0;
  if (lowerText.includes(lowerCompany)) score += 0.45;
  if (words >= 40) score += 0.35;
  if (!genericSourcePenalty) score += 0.2;

  return Math.min(1, Number(score.toFixed(2)));
}

export async function searchCompany(companyName: string, query: string): Promise<ResearchItem[]> {
  const cacheKey = `${companyName.toLowerCase()}::${query.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const response = await getTavilyClient().search(query, {
    maxResults: 5,
    searchDepth: "advanced",
    includeAnswer: false,
    includeRawContent: false
  });

  const items = (response.results ?? []).map((result) => {
    const text = [result.title, result.content].filter(Boolean).join(" - ");
    return {
      text,
      sourceUrl: result.url,
      qualityScore: qualityScore(companyName, text, result.url)
    };
  });

  searchCache.set(cacheKey, items);
  return items;
}
