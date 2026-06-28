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
  
  // 1. Company name mention (with partial split-name fallback)
  const companyTerms = lowerCompany.split(/\s+/).filter(w => w.length > 2);
  const mentionsCompany = lowerText.includes(lowerCompany) || companyTerms.some(term => lowerText.includes(term));
  if (mentionsCompany) score += 0.4;
  
  // 2. Financial/business density bonus (retains critical numbers/facts even without name repeat)
  const businessKeywords = /(revenue|earnings|profit|margin|income|growth|market|competitor|debt|cash|capEx|shares|sec|quarter|fy25|fy26|ttm|\$|\%)/i.test(lowerText);
  if (businessKeywords) score += 0.25;

  // 3. Word length score (words count)
  if (words >= 35) score += 0.25;
  else if (words >= 15) score += 0.15;

  // 4. Source penalty
  if (!genericSourcePenalty) score += 0.1;

  return Math.min(1, Number(score.toFixed(2)));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function searchCompany(companyName: string, query: string): Promise<ResearchItem[]> {
  const cacheKey = `${companyName.toLowerCase()}::${query.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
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
    } catch (error) {
      lastError = error;
      if (attempt < 1) await sleep(500);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Tavily search failed.");
}
