import Groq from "groq-sdk";

let groqClient: Groq | null = null;

export function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Missing GROQ_API_KEY. Add it to .env.local before running research.");
  }
  if (!groqClient) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

type JsonCompletionOptions = {
  model: string;
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function completeJson<T>({
  model,
  system,
  user,
  temperature = 0.2,
  maxTokens = 2048
}: JsonCompletionOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await getGroqClient().chat.completions.create({
        model,
        temperature,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Groq returned an empty response.");
      return JSON.parse(content) as T;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await sleep(500 * 2 ** attempt);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Groq request failed.");
}
