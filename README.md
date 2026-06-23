# AI Investment Research Agent

A transparent, multi-agent investment research platform built with Next.js (App Router), TypeScript, and LangGraph.js. It conducts live web searches, filters evidence, debates investment theses (Bull Analyst vs. Bear Analyst), and delivers an adjudicated verdict with fully visible reasoning.

Unlike traditional black-box chatbots, this app features a **live "thinking timeline"** that streams each stage of the agent's work as it happens, making AI decision-making completely transparent and reviewable.

---

## Technical Architecture & Flow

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
            [ LangGraph Orchestrator Graph ]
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
              - Heuristic Relevance Scoring
              - Priority Word Budgeting (1,600 Words)
                           |
                           v
             [ (Node 2) Synthesis Extraction ]
             - Structured Financial Profiling (Llama-3.1-8B)
                           |
         +-----------------+-----------------+
         | (Node 3)                          | (Node 4)
         v                                   v
[ Bull Case Analyst Thesis ]        [ Bear Case Analyst Thesis ]
(Llama-3.3-70B Parallel)            (Llama-3.3-70B Parallel)
         |                                   |
         +-----------------+-----------------+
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

## Key Features & Production Enhancements

### 1. High-Fidelity UX Design
- **Plus Jakarta Sans Typography**: Sleek, modern tech font integration.
- **Glassmorphic Theme**: Deep radial gradient backdrops with transparent panel blur borders.
- **Interactive Timeline**: Real-time pulsing stage progress with custom SVG icons (checking, synthesis, analyst debate, verdict).
- **Comparative Analyst Panels**: Side-by-side desktop columns that visually contrast the Bull and Bear arguments and their cited facts.
- **Micro-Interactions**: Clickable examples (Microsoft, Tesla, Solyndra) and a click-to-focus landing card helper to focus input instantly.

### 2. Production Rate-Limit Protections (6,000 TPM Safe)
- **Priority-Based Context Budgeting**: Filters out low-quality snippets and greedily adds the highest-scoring search results up to a strict limit of **1,600 words** (~2,150 tokens). This guarantees you will never hit Groq's Free Tier **6,000 Tokens-Per-Minute (TPM)** limit.
- **Defensive UI Rendering**: If the LLM returns structured objects or arrays for synthesis fields, the UI parses and formats them dynamically instead of throwing a React runtime child crash.
- **Structured JSON Mode**: Enforced across all LLM nodes to guarantee data maps directly to the TypeScript schema.

### 3. Rigorous Adjudication & Evaluation
- **Conservative CIO Bias**: Prompted to prioritize capital preservation. The Adjudicator defaults to `WATCH` or `PASS` if the Bear Case presents severe, unmitigated headwinds (like negative margins).
- **Divided Committee Warning**: If the self-consistency runs show a split decision ($\le$ 60% agreement), the UI displays a warning banner stating the thesis is borderline.
- **Consensus vs. Fake Percentages**: Replaces arbitrary confidence percentages with self-consistency agreement (runs agreeing/total runs) and an independent LLM-as-judge score.

---

## How to Run It

### Prerequisites
- Node.js 20+
- npm

### Local Setup
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env.local` file in the root directory:
   ```bash
   cp .env.example .env.local
   ```

3. Open `.env.local` and add your API keys:
   ```env
   GROQ_API_KEY=gsk_your_groq_key_here
   TAVILY_API_KEY=tvly-dev_your_tavily_key_here
   ```

4. Start the local development server:
   ```bash
   npm run dev
   ```
5. Open your browser and navigate to `http://localhost:3000`.

### Cloud Deployment (Vercel)
1. Push this repository to your GitHub account.
2. Sign in to [Vercel](https://vercel.com/) with GitHub.
3. Import the `ResearchInvester` repository.
4. Add `GROQ_API_KEY` and `TAVILY_API_KEY` in Project Settings -> Environment Variables.
5. Click **Deploy**. Vercel will build and deploy the Next.js App Router project.

---

## Example Pipeline Outputs

### Case 1: Microsoft (INVEST — High Consensus)
*Scenario: Testing a large, stable, well-documented tech giant.*

```text
======================================================================
STAGE: done
----------------------------------------------------------------------
[DATA QUALITY]: 0 of 20 results filtered below threshold. Sufficient data.
[SYNTHESIS]:
  - Business Model: Cloud infrastructure (Azure), productivity software (Office), enterprise services.
  - Financial Health: Extremely strong. Stable revenue growth ($65.6B in Q1 FY25, up 16% YoY).
  - Market Position: Dominant enterprise position, global leader in AI integration.
[DEBATE]:
  - Bull Case Analyst: Double-digit Azure growth and enterprise Copilot adoption.
    * Cited Facts: "Azure growth 33%", "Revenue $65.6B"
  - Bear Case Analyst: Heavy CapEx data center spend and potential FTC antitrust scrutiny.
    * Cited Facts: "CapEx rose to $19.5B", "FTC investigating licensing terms"
----------------------------------------------------------------------
[VERDICT]: INVEST
[AGREEMENT RATE]: 5/5 runs agree (Strong Consensus)
[JUDGE SCORE]: Reasoning: 9/10, Groundedness: 10/10
[REASONING]: Microsoft maintains an ironclad balance sheet with high recurring enterprise revenues. Capital expenditure expansion is heavily justified by the scale of Azure's backlog.
======================================================================
```

### Case 2: Tesla (WATCH — Divided Decision Warning Triggered)
*Scenario: Testing a high-volatility, catalyst-heavy growth stock with severe financial headwinds.*

```text
======================================================================
STAGE: done
----------------------------------------------------------------------
[DATA QUALITY]: 1 of 20 results filtered. Omitted 13 lower-priority snippets (1592 words processed).
[SYNTHESIS]:
  - Business Model: Electric vehicle production, energy storage, autonomous driving technology.
  - Financial Health: Revenue of $94.8B. Net income drop of 46.8% and negative net profit margins.
[DEBATE]:
  - Bull Case Analyst: Market capitalization of $1.59T with heavy autonomous driving catalysts.
    * Cited Facts: "Market cap $1.591T", "Semi truck production scaling"
  - Bear Case Analyst: Net profit margin dropped to -45.2% (historical 2024), margin contraction, EV competition.
    * Cited Facts: "Net income decreased by 46.8% in 2024", "Profit margin was -45.2%"
----------------------------------------------------------------------
[VERDICT]: WATCH
[WARNING]: ⚠️ Divided Committee: The adjudicator consensus is split (3/5 runs agree). The thesis is borderline.
[AGREEMENT RATE]: 3/5 runs agree (Divided Decision)
[JUDGE SCORE]: Reasoning: 8/10, Groundedness: 9/10
[REASONING]: While Tesla's brand capitalization is massive, its core automotive profit margins are under intense competitive pressure. The CIO committee elects to WATCH until net margins stabilize.
======================================================================
```

### Case 3: Solyndra (WATCH — Limited Data Warning Triggered)
*Scenario: Testing an obscure or historical entity to trigger the low-data warning flow.*

```text
======================================================================
STAGE: done
----------------------------------------------------------------------
[DATA QUALITY]: Public data is thin: 16 of 20 results filtered below threshold.
[WARNING]: ⚠️ Limited public data available. Treat this verdict with extra caution.
[SYNTHESIS]:
  - Business Model: Manufacturer of cylindrical solar panels.
  - Financial Health: Bankruptcy declared in 2011. No current revenue.
  - Recent Catalysts: No data found.
[DEBATE]:
  - Bull Case Analyst: Historical pioneer of thin-film solar technology.
    * Cited Facts: "Cylindrical solar panel design"
  - Bear Case Analyst: Total company liquidation, ceased all operations.
    * Cited Facts: "Bankruptcy declared in 2011"
----------------------------------------------------------------------
[VERDICT]: WATCH
[AGREEMENT RATE]: 5/5 runs agree (Consensus on No Data)
[JUDGE SCORE]: Reasoning: 9/10, Groundedness: 10/10
[REASONING]: Due to the complete lack of recent financial operations and news, the company does not meet basic investment liquidity criteria. WATCH is selected purely based on sparse data.
======================================================================
```

---

## Future Improvements

If given more time, the following enhancements would make the pipeline even more robust:
1. **Valuation Multiples Node**: Integrate a mathematical node that calculates DCF scenarios and PE/EV multiples rather than relying solely on qualitative descriptions.
2. **SEC Filing RAG Retrieval**: Parse 10-K and 10-Q PDF documents directly from the SEC EDGAR API with source-chunk mapping.
3. **Multi-Turn Chat Agent**: Enable the user to converse with the Adjudicator, challenging the thesis or adjusting input assumptions dynamically.
4. **Shared Redis Cache**: Replace the local in-memory TTL cache with a distributed Redis cluster for multi-instance production scale.
