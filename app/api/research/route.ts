import { NextRequest } from "next/server";
import { runResearchGraph } from "@/lib/graph/graph";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function sse(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function formatError(message: string): string {
  try {
    const jsonStart = message.indexOf("{");
    if (jsonStart !== -1) {
      const jsonStr = message.substring(jsonStart);
      const parsed = JSON.parse(jsonStr) as { error?: { message?: string; code?: string } };
      if (parsed.error?.message) {
        const msg = parsed.error.message;
        if (parsed.error.code === "rate_limit_exceeded" || msg.includes("rate_limit") || msg.includes("Limit")) {
          return `Groq API Rate Limit: You've reached your free tier limit (TPM/RPM). Please wait a minute and retry. Details: ${msg}`;
        }
        return `Groq API Error: ${msg}`;
      }
    }
  } catch {
    // Ignore parsing error and fallback
  }

  if (message.includes("413") || message.includes("too large") || message.includes("TPM")) {
    return "Groq Request Limit: The search context is too large for the free tier tokens-per-minute (TPM) limit. Please wait a minute and retry.";
  }

  return message;
}

export async function GET(request: NextRequest) {
  const companyName = request.nextUrl.searchParams.get("company")?.trim();

  if (!companyName) {
    return new Response(JSON.stringify({ error: "Company name is required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const aborted = () => request.signal.aborted;
        for await (const state of runResearchGraph(companyName)) {
          if (aborted()) break;
          controller.enqueue(sse("stage", state));
        }
        if (!aborted()) {
          controller.enqueue(sse("complete", { ok: true }));
        }
      } catch (error) {
        if (!request.signal.aborted) {
          const message = error instanceof Error ? error.message : "Research failed.";
          controller.enqueue(sse("error", { message: formatError(message) }));
        }
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
}
