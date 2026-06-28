# AI Engineer Interview Preparation Playbook — ResearchInvester

This guide compiles everything you need to know to present this assignment during your technical interview for an **AI Engineer** role. It explains the system architecture, code file details, production challenges, and how to answer technical grilling questions from senior engineers.

---

## 1. The 60-Second Elevator Pitch
> *"I built a transparent, multi-agent investment research orchestrator using Next.js, LangGraph.js, Groq, and Tavily. Instead of using a single-prompt chatbot wrapper, I designed a structured pipeline where specialized nodes handle search, quality gates, synthesis, parallel analyst debate (Bull vs. Bear), and committee adjudication. The key product differentiator is **transparency of reasoning**—the entire state transition streams to the user in real time via Server-Sent Events (SSE) and an interactive animated pipeline diagram. Additionally, I implemented production-grade safety mechanisms: priority-based token budgeting to stay under strict API limits, request abort signal checking to stop execution when a user disconnects, self-consistency sampling to replace uncalibrated confidence percentages, and defensive UI rendering to prevent React child crashes on unstructured LLM payloads."*

---

## 2. Technical Architecture & Data Flow

```text
               [ User Input: Company Name ]
                           |
                           v
              [ Next.js Frontend Page ]
                           |
                           v
           [ /api/research SSE Stream Endpoint ]
                           |
                           v
         [ Manual Orchestrator Generator Flow ]
                           |
       +-------------------+-------------------+
       | (Node 1)                              |
       v                                       v
[ Tavily Search: Overview ]            [ Tavily Search: News ]
[ Tavily Search: Financials ]          [ Tavily Search: Competitors ]
       |                                       |
       +-------------------+-------------------+
                           |
                           v
              [ (Node 1.5) Quality Gate ]
              - Heuristic Relevance Scoring (Word length, mention count)
              - Priority Word Budgeting (1,600 Words context cap)
                           |
                           v
             [ (Node 2) Synthesis Extraction ]
             - Structured Financial Profiling (Llama-3.1-8B)
                           |
         +-----------------+-----------------+-----------------+
         | (Node 3)                          | (Node 4)        | (Node 2.5)
         v                                   v                 v
[ Bull Case Analyst ]               [ Bear Case Analyst ]   [ Competitor Map ]
(Llama-3.3-70B Parallel)            (Llama-3.3-70B Parallel)(Llama-3.1-8B Parallel)
         |                                   |                 |
         +-----------------+-----------------+-----------------+
                           |
                           v
             [ (Node 5) Adjudication Verdict ]
             - Conservative CIO Committee (Llama-3.3-70B)
                           |
         +-----------------+-----------------+
         | (Node 6)                          | (Node 7)
         v                                   v
[ Self-Consistency Runs (5x) ]       [ Reasoning Judge Grade ]
(Llama-3.3-70B Temp: 0.85)          (Llama-3.3-70B)
         |                                   |
         +-----------------+-----------------+
                           |
                           v
             [ Final UI Stream Completion ]
```

---

## 3. File-by-File Technical Guide for AI Engineers

### [lib/graph/state.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/state.ts) — State Schema
- **What it does**: Represents the shared mutable memory of our graph execution.
- **Key Details**:
  - We track `filteredResearch` separately from `rawResearch` to isolate filtered junk and preserve data lineage.
  - Added `competitorAnalysis` state field to hold competitor name, relationship description, and threat level.

### [lib/graph/graph.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/graph.ts) — Orchestrator & Wiring
- **What it does**: Controls execution of the pipeline nodes using an **Async Generator** (`runResearchGraph`) to yield state changes after every step.
- **Key Details**:
  - **Manual Orchestration**: The LangGraph StateGraph structure is fully defined in types, but compiled execution is avoided to give us 100% control over SSE packets, cache replaying, and custom abort signals.
  - **Promise.all Parallelism**: Runs independent I/O-bound tasks concurrently to slash latency:
    - 4 parallel searches in `researchNode`.
    - Bull analyst, Bear analyst, and Competitor map nodes run in parallel.
    - Self-consistency N=4 reruns and Judge evaluation run in parallel.

### [lib/cache.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/cache.ts) — Cache Layer
- **What it does**: Simple in-memory cache using a `Map` with Time-To-Live (TTL) expiration.
- **Key Details**:
  - Search results are cached for **6 hours** (protecting Tavily API limits).
  - Pipeline final results are cached for **1 hour**. Replaying cached states to the client has a $250\text{ms}$ artificial delay per stage so the timeline transitions look consistent and natural rather than jarringly instantaneous.

### [lib/groq.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/groq.ts) — LLM Client Helper
- **What it does**: Instantiates the Groq SDK and handles JSON completions.
- **Key Details**:
  - **Exponential Backoff**: Retries failed calls 3 times with sleeps of $500\text{ms} \times 2^{\text{attempt}}$.
  - **Structured output**: Enforces JSON mode (`{ type: "json_object" }`).
  - **Token bounds**: Added explicit `max_tokens` configuration to prevent cost runaway or parsing truncated content.

### [lib/tavily.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/tavily.ts) — Web Search Client
- **What it does**: Connects to the Tavily Search API.
- **Key Details**:
  - **Relevance Heuristic**: Computes a score from $0$ to $1$ based on snippet length ($\ge 40$ words), company name mention, and listicle/spam domain penalties.
  - **Retry support**: Added retry logic (2 attempts with $500\text{ms}$ backoff) to protect against transient web queries failing.

### [lib/graph/nodes/research.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/research.ts) — Web Searcher
- **What it does**: Fires 4 parallel Tavily searches: business overview, recent news, financials, and competitors.
- **Key Details**:
  - **Dynamic Year**: Dynamically queries using the current year (`new Date().getFullYear()`) so results are always fresh.

### [lib/graph/nodes/qualityGate.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/qualityGate.ts) — Context Budgeting
- **What it does**: Filters snippets (score $< 0.3$) and budget-caps the inputs.
- **Key Details**:
  - **Priority-Based Budgeting**: Filters and sorts snippets, adding them greedily to context up to a strict limit of **1,600 words** (~2,150 tokens) to guarantee the prompt fits within Groq's Free Tier **6,000 TPM** limit.

### [lib/graph/nodes/synthesize.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/synthesize.ts) — Synthesizer
- **What it does**: Restructures filtered snippets into 5 investment dimensions (business model, financial health, etc.) using `llama-3.1-8b-instant`.
- **Key Details**:
  - System prompt restricts model from fabricating info if not present in snippets.

### [lib/graph/nodes/competitorMap.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/competitorMap.ts) — Competitor Node
- **What it does**: Parallel node that uses Llama 8B to extract up to 5 competitors, relationship descriptions, and threat levels (high/medium/low) from synthesis data.

### [lib/graph/nodes/bullCase.ts & bearCase.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/bullCase.ts) — The Debaters
- **What it does**: Formulates investment theses using `llama-3.3-70b-versatile`.
- **Key Details**:
  - Prompt forces model to cite numerical facts and return them in a `citedFacts` array.

### [lib/graph/nodes/adjudicator.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/adjudicator.ts) — The Committee Personas
- **What it does**: Weighs analyst cases and reaches a verdict (`INVEST`, `PASS`, `WATCH`).
- **Key Details**:
  - **Persona-Driven Context**: Upgraded to accept a `persona` parameter (CIO, VC Growth Partner, Value Analyst, Macro Strategist, Contrarian Specialist), adapting its decision bias and system prompts dynamically based on their respective risk parameters.
  - **Capital Preservation Directive**: Defaults to CIO. If the Bear case presents severe unmitigated headwinds (negative margins, net losses), it defaults to `WATCH` or `PASS`. Enforces `WATCH` on thin data (`sufficientData = false`).

### [lib/graph/nodes/selfConsistency.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/selfConsistency.ts) — The Board Room Committee Roll Call
- **What it does**: Executes the self-consistency voting process.
- **Key Details**:
  - **Simulated Committee Voting**: Instead of simply rerunning the same prompt N=4 times (which suffers from mode collapse), the node runs the 4 alternative expert personas in parallel at temperature `0.75`.
  - **Vote Lineage**: Returns a full `personaDecisions` mapping of which member voted what, simulating a board meeting. This results in realistic, nuanced voting distributions on marginal companies (like Tesla) rather than a rigid 5/5 consensus.

### [lib/graph/nodes/judge.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/lib/graph/nodes/judge.ts) — Critic
- **What it does**: Grades reasoning flow and groundedness on a $0$ to $10$ scale using `llama-3.3-70b-versatile`.

### [app/api/research/route.ts](file:///c:/Users/hoshi/Documents/ResearchInverster/app/api/research/route.ts) — SSE Stream Endpoint
- **What it does**: Streams stage updates using Server-Sent Events (SSE).
- **Key Details**:
  - **Request Abort Check**: Listens to `request.signal.aborted` to halt node generation if a user leaves the tab.

### [components/PipelineDiagram.tsx](file:///c:/Users/hoshi/Documents/ResearchInverster/components/PipelineDiagram.tsx) — Visualizer
- **What it does**: Renders an interactive SVG/CSS flowchart of the nodes. Active/complete stages are colored and animated dynamically.

### [components/CompetitorMap.tsx](file:///c:/Users/hoshi/Documents/ResearchInverster/components/CompetitorMap.tsx) — Competitor Landscape
- **What it does**: Radial CSS landscape placing the target company in the center and competitors around it with threat indicators.

---

## 4. Technical Grilling Prep (Interview Q&A)

### Q1: Why did you run the Bull and Bear Case nodes in parallel instead of sequentially?
> **Answer**: *"Since the Bull and Bear analysts act as independent experts, neither node's input depends on the other's output. Running them sequentially would double the network latency. Because our bottleneck is I/O latency to Groq, parallel execution using `Promise.all` cuts execution time for this stage from ~5 seconds to ~2.5 seconds. Sequential would only make sense if we wanted the Bear analyst to directly critique the Bull analyst's arguments, but for an objective investment committee, independent views are cleaner."*

### Q2: Why did you choose manual orchestration inside `graph.ts` instead of compiled LangGraph graphs (`.compile().stream()`)?
> **Answer**: *"LangGraph's compiled stream model is heavily node-centric and yields all intermediate state transitions, making it very verbose and difficult to format into clean Server-Sent Events (SSE). Manual orchestration using an async generator gives us absolute control over exactly what packets are sent to the client, lets us implement Promise.all parallel branches natively, and allows us to easily replay cached results with artificial user experience delays."*

### Q3: LLMs tend to be overoptimistic ("yes-men") and recommend "INVEST" for almost anything. How did you calibrate this?
> **Answer**: *"I solved this using three layers: first, the Adjudicator's system prompt is framed as a skeptical Chief Investment Officer focused on capital preservation, instructing it to default to `WATCH` or `PASS` on severe financial headwinds. Second, I set up a self-consistency check running at a higher temperature (`0.85`). This forces the model to explore alternate paths on borderline decisions. Third, if the runs show split consensus ($\le 60\%$), the UI triggers a 'Divided Committee Warning' to alert the user that the thesis is marginal, rather than hiding the division behind a high confidence rate."*

### Q4: How does your code handle Groq's Free Tier Token-Per-Minute (TPM) limits?
> **Answer**: *"The Groq Free Tier has a strict limit of 6,000 TPM, which is easily exceeded when searching complex companies. I built a priority-based context budget in the quality gate node. The code evaluates all search results, sorts them by relevance score, and greedily fits them into the context up to a strict budget of 1,600 words (~2,150 tokens). Any lower-priority results that exceed this budget are omitted. This guarantees that all downstream prompts stay under the 6,000 token limit, preventing 413 Payload Too Large errors."*

### Q5: Why did you choose Server-Sent Events (SSE) over WebSockets or Polling?
> **Answer**: *"Polling introduces significant connection overhead and request parsing, while WebSockets require two-way communication channel maintenance. Since this is a one-way streaming task—where the server pushes stage updates to the client as they complete—Server-Sent Events (SSE) is the lightest and most robust choice. It runs over standard HTTP, supports automatic reconnection, and maintains a single open streaming connection with low overhead. I also added request abort checking on the server to close connection sockets when a user disconnects, avoiding wasted API bills."*
