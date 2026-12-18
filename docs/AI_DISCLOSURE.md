# AI Disclosure Statement

HETIC 2026 Equal Access rule: runtime is free tier or open-weight only. A paid model at runtime, or a disclosure that hides one, is grounds for disqualification. This file lists every model we actually run and every coding agent that helped build the repo.

**Design budget:** 2 model calls on a live run, planned at about **6–9K tokens** combined, **estimated cost USD 0.00**. Call 1 input is capped at 5,500 tokens (`fitsPrompt` ceiling in `src/lib/llm.ts`). Call 2 receives verified spans only and stays under 4,000 input tokens (ceiling 3,999). Output tokens are whatever the free tier returns; they are not billed to us. A clean Replay is **0 calls and 0 tokens**. `usage.estimatedCostUsd` in the API type is the constant `0`. If a provider starts charging the free tier, the run is out of policy and must be disabled, not quietly paid.

**Measured live run, 18 December 2026.** One `POST https://factseal.vercel.app/api/analyze` of pack `clinic-auto-reports`, `mode: "live"`, `simulateHallucination: true`, pre-commitment `survived` at `82`:

| Field | Measured |
| :--- | :--- |
| HTTP | 200 in 4,104 ms (~4.1 s) end to end |
| `mode` / `isRecordedReplay` | `live` / `false` |
| `estimatedCostUsd` | `0` (`$0.00`) |
| `usage` | `totalLlmCalls: 2`, `totalInputTokens: 2202`, `totalOutputTokens: 2180`, **4,382 tokens** (inside the 6–9K budget) |
| Board | 15 verified quotes, 2 dropped (1 model miss + 1 simulated hallucination), 4 unique participants, `hardEvidenceRatio: 0.2`, `devilsAdvocate.status: "completed"`, `calibration.evidenceSignal: "contradicted"` |

| Step | Provider | Model | Status | Duration | Tokens |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `pii_redact` | `deterministic` | — | deterministic | 0 ms | 0 / 0 |
| `extract_and_grade` | `groq-free` | `openai/gpt-oss-20b` | `ok` | 1,758 ms | 1,476 in / 1,477 out (2,953) |
| `verify_citations` | `deterministic` | — | deterministic | 2 ms | 0 / 0 |
| `count_participants` | `deterministic` | — | deterministic | 2 ms | 0 / 0 |
| `devils_advocate` | `groq-free` | `openai/gpt-oss-120b` | `ok` | 1,710 ms | 726 in / 703 out (1,429) |

This board is the live extraction. It is not the bundled clinic replay. That file has 16 verified quotes, 1 dropped quote, and a stored `hardEvidenceRatio` of 0.12 (2 of 16). A Replay response recomputes the ratio as 2/16 = 0.125, and the on-screen percent rounds 12.5 to 13. Plant a fake quote adds a second drop and leaves those 16 verified quotes in place. Codex’s public Replay POST on the same day returned that recomputed 0.125, with 2 dropped quotes because the fake quote was on.

**Failure path, same day, earlier local attempt.** Groq Free returned HTTP 400 and OpenRouter `:free` returned HTTP 429. FactSeal returned the labeled fixture replay (`isRecordedReplay: true`, `estimatedCostUsd: 0`). No paid model was called. The response stayed visibly Replay. On that path each refused HTTP attempt increments `totalLlmCalls` before the body is dropped, so the labeled replay can show 2 calls and 0 tokens. That counter is the failed attempts, not a successful inference, and it is not the 4,382-token run above.

## 1. Runtime models

These are the only models the deployed app is allowed to call. Keys, when present, are server environment variables. They are not in the repo, the client bundle, or the demo video.

| Provider | Model id | Plan | Role | Calls per live run | Tokens |
| :--- | :--- | :--- | :--- | ---: | :--- |
| Groq | `openai/gpt-oss-20b` | Free tier. No payment method. | Call 1. Extract candidate quotes, one of six Mom-Test grades (`past_behaviour`, `workaround`, `commitment`, `opinion`, `compliment`, `hypothetical`), stance, short reason, contradiction candidates. Strict JSON. | 1 | ≤ 5,500 input plus the JSON output. Sent the redacted excerpts, not a separate unredacted copy. |
| Groq | `openai/gpt-oss-120b` | Free tier. Separate TPM bucket from the 20B. | Call 2. Devil’s advocate: competing explanation, strongest counter-case, challenged assumptions, one disconfirming experiment. | 1 | Verified spans + hypothesis only, under 4,000 input tokens. Never the full transcripts. |
| OpenRouter | `google/gemma-4-31b-it:free` | `:free` suffix only. Credits not purchased. Account balance must not be driven negative. | Fallback if Groq returns 429 or 5xx. Hardcoded id. Any other id is rejected. | 0 on the happy path. At most 1 attempt per failed Groq call. | Same payload as the call it replaces. |
| None | `fixture-replay` | Local JSON in `public/fixture-replay.json` | `mode: "replay"`, or neither key configured and `fixtureId` is known. `isRecordedReplay: true`. | 0 | 0 |

Health check (`GET /api/health`) reports `extractor`, `critic`, and `fallback` as those three ids, plus whether each key is configured. It does not report quotas. On **02 Evidence** the banner is `Recorded fixture replay · 0 model calls · $0.00` or `Live · N calls · X tok · $0.00`, and each quote row shows `Why <grade>:` without opening Override. The **AI trace** drawer (desktop button, or the phone **REPLAY** / **LIVE** button) is titled **Run log** / **AI trace** and shows calls, tokens in and out, `$0.00`, the pipeline, privacy, and the Equal Access model ids.

**Public deploy, checked 18 December 2026.** `GET https://factseal.vercel.app/api/health` returned:

```json
{"status":"ok","runtimeProviders":{"groqConfigured":true,"openrouterConfigured":true},"replayAvailable":true,"models":{"extractor":"openai/gpt-oss-20b","critic":"openai/gpt-oss-120b","fallback":"google/gemma-4-31b-it:free"}}
```

The UI still defaults to Replay (`useState` initial mode is `"replay"`), so a judge who only clicks through the demo makes **0 calls and spends $0.00**. The spine toggle **Live** uses those free-tier keys. Live is also $0.00. A local clone with empty `.env.local` reports both booleans `false` and stays on Replay.

### Why these caps

Groq’s free-tier tables have conflicted (console vs docs, and a mid-December 2026 tightening). We plan as if each model is about 10 RPM, 100 RPD, 8K TPM, and 200K TPD, organization-wide, reset midnight UTC. Two sequential calls on two model ids stay inside that. Parallel calls and per-excerpt calls do not. OpenRouter `:free` is a shared 50 requests/day when no credits have been bought. That is why it is a fallback, not the primary, and why the default judge path is Replay.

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

These wrote or edited repository files. They are **not** called when a founder or a judge runs FactSeal. No build-time key is in the deployed project.

| Tool | Role in the build | Plan as used | Called at runtime? |
| :--- | :--- | :--- | :--- |
| Antigravity / Neon | UI surfaces (`src/app/layout.tsx`, `src/app/page.tsx`, `src/components/*`, global CSS), orchestration of the hackathon workspace. | Whatever account the builder already had. Not a runtime dependency. | No |
| Codex | Server and pure logic: `src/lib/pii.ts`, `verifier.ts`, `llm.ts`, `export.ts`, `src/app/api/analyze/route.ts`, `src/app/api/health/route.ts`, `tests/*.test.ts`. | Builder’s coding-agent plan. Not shipped. | No |
| Kiro CLI (Claude Opus 5.5) | Synthetic fixtures, `public/fixture-replay.json`, `benchmark/*`, and UI components (`src/components/*`, `globals.css`) alongside Antigravity. | Builder’s coding-agent plan. Not shipped. | No |
| Grok 4.7 | This documentation set: `README.md` and the files in `docs/` (`ARCHITECTURE.md`, `architecture.svg`, `architecture.excalidraw`, `AI_DISCLOSURE.md`, `HUMAN_JUDGMENT.md`, `RESPONSIBLE_AI.md`, `TIME_SAVED_REPORT.md`, `DEVPOST_SUBMISSION.md`, `DEMO_VIDEO_SCRIPT.md`). | Builder’s coding-agent plan. Not shipped. | No |

If a builder used an additional assistant and it is not in this table, add it before submit. An incomplete build-time list is a false disclosure.

## 3. Open-source libraries we ship

Declared because the rules ask for pre-existing components to be named. None of them is an AI API. Versions are the ranges in `package.json` as of this pass.

| Library | Declared | Role |
| :--- | :--- | :--- |
| `next` | `^15.2.4` | App Router, server routes, deploy target |
| `react` | `^19.0.0` | UI |
| `react-dom` | `^19.0.0` | UI |
| `framer-motion` | `^15.0.2` | Stage motion in the spine, evidence ledger, calibration arc, and the wax-seal unlock. Not a model. |
| `lucide-react` | `^0.469.0` | Icons |
| `zod` | `^3.24.2` | `AnalyzeRequest` validation on `POST /api/analyze` |
| `tailwindcss` | `^4.0.15` (dev) | Styling |
| `@tailwindcss/postcss` | `^4.0.15` (dev) | Tailwind PostCSS plugin |
| `typescript` | `^5.8.2` (dev) | Source language. `npm run typecheck` is `tsc --noEmit`. |
| `vitest` | `^3.0.8` (dev) | `npm test` |
| `@types/node` | `^22.13.10` (dev) | Node types |
| `@types/react` | `^19.0.10` (dev) | React types |
| `@types/react-dom` | `^19.0.4` (dev) | React DOM types |

No LangChain, no vector store, no paid SDK. Node.js itself is the runtime.

## 4. Data sent to a model, when Live is on

- Redacted excerpt text and the hypothesis go to Groq on Call 1.
- Verified quote strings and the hypothesis go to Groq on Call 2. Participant metadata, extraction reasons, and the locked prediction stay out of that prompt.
- The same payloads go to OpenRouter only if that Groq call failed.
- Replay sends nothing.

The public project has both free keys set. Judges who leave the spine on Replay send us nothing to forward. Judges who switch to Live send redacted excerpt text to Groq’s free tier (and to OpenRouter only if Groq fails). We do not control either provider’s logging. That is why the UI defaults to Replay, and why the product tells a founder not to paste real personal data into the public URL. Details are in [`RESPONSIBLE_AI.md`](RESPONSIBLE_AI.md).

## 5. One-run cheat sheet for the Devpost form

| Question | Honest answer |
| :--- | :--- |
| Models a judge hits if they only press Replay | None. Recorded JSON. The public UI opens in this mode. |
| Models a judge hits if they switch the public app to Live | `openai/gpt-oss-20b`, then `openai/gpt-oss-120b`. Keys are already configured. Still $0.00. |
| If Groq is down | `google/gemma-4-31b-it:free`, then Replay or a skipped critic. |
| Calls | Measured live run: 2, both Groq Free, both `ok`. Clean Replay: 0. A refused HTTP attempt still increments `totalLlmCalls` before fallback. |
| Tokens | Measured live run: 2,202 in + 2,180 out = **4,382**. Design budget was ~6–9K. |
| Cost | $0.00. Do not add a card to make the demo feel safer. |
| Who built it | Antigravity / Neon, Codex, Kiro CLI Opus 5.5, Grok 4.7, plus the human authors. |
