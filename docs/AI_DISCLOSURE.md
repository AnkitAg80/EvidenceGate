# AI Disclosure Statement

HETIC 2026 Equal Access rule: runtime is free tier or open-weight only. A paid model at runtime, or a disclosure that hides one, is grounds for disqualification. This file lists every model we actually run and every coding agent that helped build the repo.

**Design budget, not a measurement:** 2 model calls on a live run, on the order of **6–9K tokens** combined, **estimated cost USD 0.00**. Call 1 input is capped at 5,500 tokens. Call 2 receives verified spans only and stays under 4,000 input tokens. Output tokens are whatever the free tier returns; they are not billed to us. Replay Mode is **0 calls and 0 tokens**. The Devpost page must replace this paragraph’s range with the `usage` object from a real run. That number is not in this repository yet. Do not invent it.

`usage.estimatedCostUsd` in the API type is the constant `0`. If a provider starts charging the free tier, the run is out of policy and must be disabled, not quietly paid.

## 1. Runtime models

These are the only models the deployed app is allowed to call. Keys, when present, are server environment variables. They are not in the repo, the client bundle, or the demo video.

| Provider | Model id | Plan | Role | Calls per live run | Tokens |
| :--- | :--- | :--- | :--- | ---: | :--- |
| Groq | `openai/gpt-oss-20b` | Free tier. No payment method. | Call 1. Extract candidate quotes, one of six Mom-Test grades (`past_behaviour`, `workaround`, `commitment`, `opinion`, `compliment`, `hypothetical`), stance, short reason, contradiction candidates. Strict JSON. | 1 | ≤ 5,500 input plus the JSON output. Not sent the raw unredacted text. |
| Groq | `openai/gpt-oss-120b` | Free tier. Separate TPM bucket from the 20B. | Call 2. Devil’s advocate: competing explanation, strongest counter-case, challenged assumptions, one disconfirming experiment. | 1 | Verified spans + hypothesis only, under 4,000 input tokens. Never the full transcripts. |
| OpenRouter | `google/gemma-4-31b-it:free` | `:free` suffix only. Credits not purchased. Account balance must not be driven negative. | Fallback if Groq returns 429 or 5xx. Hardcoded id. Any id that does not end in `:free` is rejected. | 0 on the happy path. At most 1 attempt per failed Groq call. | Same payload as the call it replaces. |
| None | `fixture-replay` | Local JSON in `public/fixture-replay.json` | `mode: "replay"`, or no key configured for a known `fixtureId`. `isRecordedReplay: true`. | 0 | 0 |

Health check (`GET /api/health`) reports `extractor`, `critic`, and `fallback` as those three ids, plus whether each key is configured. It does not report quotas. The on-screen trace reports provider, model id, duration, and token counts for the run you are looking at.

### Why these caps

Groq’s free-tier tables have conflicted (console vs docs, and a mid-December 2026 tightening). We plan as if each model is about 10 RPM, 100 RPD, 8K TPM, and 200K TPD, organization-wide, reset midnight UTC. Two sequential calls on two model ids stay inside that. Parallel calls and per-excerpt calls do not. OpenRouter `:free` is a shared 50 requests/day when no credits have been bought. That is why it is a fallback, not the primary, and why judges are pointed at Replay.

### Explicitly excluded at runtime

| Thing people will assume we use | Why it is not in the binary |
| :--- | :--- |
| Mistral direct API | The team’s 15 Dec 2026 check treats the direct API as HTTP 402 for this project. The official help page still describes a free prototyping mode, but the numeric limits are unpublished and a 402 on demo day is a paid-or-dead endpoint. We do not depend on it. |
| Hugging Face Inference Providers | Pricing page: free accounts have **no** monthly credits. PRO is $9/month. A 402 is not a free tier. Not called. |
| Gemini, including Google Search grounding | Not a runtime provider. Grounding on Gemini 3 and newer is billed per search query the model decides to run, including queries it does not cite, after a finite monthly allowance (published figure: 5,000 free searches, then $14 per 1,000). That is a bill risk. Gemini free-of-charge chat also has EEA / UK / Switzerland serving caveats that matter for a Paris jury, and unpaid prompts may be used to improve Google products. We do not send interview text there. |
| Groq `browser_search` | Built-in tool on the gpt-oss models, backed by Exa. The pricing page does not say $0. It also fights structured JSON. Disabled. We do not search the web. |
| OpenAI, Anthropic, or any other paid API | Banned by the hackathon and absent from `src/lib/llm.ts`’s allow-list. |
| Buying OpenRouter credits, Groq Developer plan, or attaching a card “to raise the limit” | A paid plan. Forbidden even if the model weights are open. |
| A third “rewrite the homepage” or “summarize again” call | The export is deterministic markdown. |

Organizer docs list Mistral, Hugging Face, and Gemini as examples of free tools. Our disclosure follows the endpoints we verified, not the examples, where they disagree.

## 2. Build-time AI coding agents

These wrote or edited repository files. They are **not** called when a founder or a judge runs Evidence Gate. No build-time key is in the deployed project.

| Tool | Role in the build | Plan as used | Called at runtime? |
| :--- | :--- | :--- | :--- |
| Antigravity / Neon | UI surfaces (`src/app/layout.tsx`, `src/app/page.tsx`, `src/components/*`, global CSS), orchestration of the hackathon workspace. | Whatever account the builder already had. Not a runtime dependency. | No |
| Codex | Server and pure logic: `src/lib/pii.ts`, `verifier.ts`, `llm.ts`, `export.ts`, `src/app/api/analyze/route.ts`, `src/app/api/health/route.ts`, `tests/*.test.ts`. | Builder’s coding-agent plan. Not shipped. | No |
| Kiro CLI (Claude Opus 5.5) | Synthetic fixtures, `public/fixture-replay.json`, and the benchmark protocol under `benchmark/`. | Builder’s coding-agent plan. Not shipped. | No |
| Grok 4.7 | This documentation set: `README.md` and the files in `docs/` listed in `CONTRACT.md`. | Builder’s coding-agent plan. Not shipped. | No |

If a builder used an additional assistant and it is not in this table, add it before submit. An incomplete build-time list is a false disclosure.

## 3. Open-source libraries we ship

Declared because the rules ask for pre-existing components to be named. None of them is an AI API.

| Library | Role | Where it is declared |
| :--- | :--- | :--- |
| Next.js 15 | App Router, server routes, deploy target | `package.json` |
| React 19 and React DOM | UI | `package.json` |
| Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/postcss`) | Styling | `package.json` |
| Zod | `AnalyzeRequest` validation | `package.json` |
| Lucide React | Icons | `package.json` |
| Vitest | `npm test` (`tests/**/*.test.ts`) | `package.json` devDependencies |
| TypeScript | Source language | `package.json` devDependencies |

No LangChain, no vector store, no paid SDK. Node.js itself is the runtime.

## 4. Data sent to a model, when a live key exists

- Redacted excerpt text and the hypothesis go to Groq on Call 1.
- Verified quote strings, grades, and the hypothesis go to Groq on Call 2.
- The same payloads go to OpenRouter only if Groq failed.
- Replay sends nothing.

We do not control Groq’s or OpenRouter’s logging on the free tier. That is why the public judge deployment is Replay, and why the UI tells a founder not to paste real personal data. Details are in [`RESPONSIBLE_AI.md`](RESPONSIBLE_AI.md).

## 5. One-run cheat sheet for the Devpost form

| Question | Honest answer |
| :--- | :--- |
| Models a judge hits if they only press Replay | None. Recorded JSON. |
| Models a judge hits if the project has a Groq key and they press Live | `openai/gpt-oss-20b`, then `openai/gpt-oss-120b`. |
| If Groq is down | `google/gemma-4-31b-it:free`, then Replay or a skipped critic. |
| Calls | 2 live, or 0 replay. A fallback adds attempts; it does not add a feature. |
| Tokens | Design budget ~6–9K live. **Paste measured `usage` here before submit.** |
| Cost | $0.00. Do not add a card to make the demo feel safer. |
| Who built it | Antigravity / Neon, Codex, Kiro CLI Opus 5.5, Grok 4.7, plus the human authors. |
