# AI Investment Research Agent

## Overview

This is a transparent AI investment research agent for company analysis. It takes a company name, gathers live web research with Tavily, runs the evidence through a structured LangGraph pipeline, and returns an `INVEST`, `PASS`, or `WATCH` verdict with visible reasoning. The main product decision is transparency: the UI shows each stage of the agent's work as it happens instead of hiding everything behind one chatbot response.

The app is built for a lightweight 8GB RAM CPU-only development machine. It does not run local models, local embeddings, a vector database, or any heavy local inference. Groq handles LLM calls in the cloud, Tavily handles search, and the local Next.js app acts as a thin orchestration and streaming layer.

## How to run it

Prerequisites:

- Node.js 20+
- npm
- Optional: Python 3.11+ if you want a local `venv` for transcript/export/helper scripts
- Groq API key from [groq.com/console](https://groq.com/console)
- Tavily API key from [tavily.com](https://tavily.com)

Install and run locally:

```bash
npm install
cp .env.example .env.local
```

Add your keys to `.env.local`:

```bash
GROQ_API_KEY=your_groq_key
TAVILY_API_KEY=your_tavily_key
```

Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional Python virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
```

The core app is TypeScript/Next.js, so project libraries are installed with `npm install`. The `venv` is useful for any Python helper scripts you add later, for example exporting transcripts, converting reports, or running separate evaluation notebooks without polluting your system Python.

Deploy to Vercel:

1. Push this repo to GitHub.
2. Import the repo at [vercel.com/new](https://vercel.com/new).
3. Add `GROQ_API_KEY` and `TAVILY_API_KEY` in Project Settings -> Environment Variables.
4. Deploy. Vercel auto-detects Next.js.

CLI deploy option:

```bash
npm install -g vercel
vercel
vercel env add GROQ_API_KEY
vercel env add TAVILY_API_KEY
vercel --prod
```

## How it works

Architecture:

```text
User input
  |
  v
Next.js page
  |
  v
/api/research SSE route
  |
  v
LangGraph pipeline
  |
  +--> Tavily research, 4 searches in parallel
  +--> Quality gate, no LLM
  +--> Groq synthesis, 8B model
  +--> Bull case + bear case, 70B model in parallel
  +--> Adjudicator verdict, 70B model JSON mode
  +--> Self-consistency + judge evaluation in parallel
  |
  v
Live timeline + verdict card
```

Pipeline stages:

1. `research_node`: runs four Tavily searches for business overview, recent news, financials, and competitors. Each search is cached for 6 hours.
2. `quality_gate_node`: scores and filters weak snippets using cheap heuristics before any LLM sees them.
3. `synthesize_node`: compresses filtered research into business model, financial health, market position, recent catalysts, and risk factors. It is instructed to write `No data found` rather than inventing missing facts.
4. `bull_case_node` and `bear_case_node`: build opposing investment arguments from the synthesis and raw filtered snippets.
5. `adjudicator_node`: reviews the bull and bear analyst reports and produces a structured verdict.
6. `self_consistency_node`: reruns the adjudicator four more times and reports how many decisions agree.
7. `judge_node`: grades reasoning quality and groundedness without changing the verdict.

## Key decisions & trade-offs

Bull/bear/adjudicate over a single prompt: a single prompt can produce a plausible answer, but it hides the reasoning path. Separate analyst roles make the trade-offs visible and easier to inspect.

Parallel search: Tavily and Groq calls are network-bound. Running independent searches and evaluations in parallel reduces latency without adding meaningful CPU load to the local machine.

Tavily over raw scraping: Tavily returns clean, citation-ready snippets for agent workflows. Raw scraping would add fragile parsing, site-specific failures, and more legal/product complexity than this assignment needs.

SSE over polling: Server-Sent Events let the API push stage updates as soon as they finish. Polling would be simpler to host but slower-feeling and wasteful during long LLM calls.

Groq for LLMs: Groq gives fast hosted inference and a practical free-tier path for a 7-day project. It also keeps the local machine free of model weights and GPU requirements.

Zero local inference: the app never loads embedding models, vector databases, or transformer libraries locally. This keeps local development realistic on an 8GB RAM CPU-only laptop.

In-memory caching: Tavily search results are cached for 6 hours and full pipeline outputs are cached for 1 hour. This keeps repeated demo runs fast and avoids burning free-tier API limits. The trade-off is that cache is per process, so it is not shared across multiple Vercel instances.

No confidence percentage: an LLM saying "78% confident" is not calibrated probability. This app reports self-consistency agreement and an LLM-as-judge score instead. Those are still imperfect proxies, not ground-truth validation against real investment outcomes.

Synthesis vs raw data: synthesis keeps prompts short and reduces cost, but it can drop details. Bull and bear nodes receive both the synthesis and filtered raw snippets so they can recover specific facts when needed.

No database or auth: this is a deliberate scope cut. The agent is stateless per request, backed only by process-local cache.

## Example runs

Microsoft:

```text
[PASTE OUTPUT HERE]
```

Mid-size public company:

```text
[PASTE OUTPUT HERE]
```

Obscure or early-stage company expected to trigger limited-data behavior:

```text
[PASTE OUTPUT HERE]
```

## What you would improve with more time

Add a valuation model node that calculates revenue multiples, margin trends, and simple scenario ranges instead of relying only on qualitative reasoning.

Add retrieval over SEC filings and investor presentations, with source-aware chunking and citations.

Add multi-turn follow-up Q&A so a user can challenge the verdict, ask for alternative assumptions, or inspect a specific risk.

Replace the in-memory cache with Redis only if the app needed multi-instance production scale.

Build a labeled historical evaluation set to calibrate verdict quality against real outcomes. Self-consistency and judge scores are useful diagnostics, but they are not the same as measured predictive accuracy.
