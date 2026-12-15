# Architecture

Evidence Gate is one Next.js 15 App Router process. The browser holds the draft and the ruling. The server is stateless: it validates a request, redacts, calls at most two free models, checks the quotes with ordinary string code, and returns JSON. Nothing is written to a database.

The drawing in [`architecture.excalidraw`](architecture.excalidraw) is the same pipeline. Open it at [excalidraw.com](https://excalidraw.com) via **Open** → the file. This page is the failure-mode companion.

## Pipeline

```mermaid
flowchart TD
  A["1. Intake<br/>hypothesis, segment, excerpts"] --> B["2. Client PII redactor<br/>emails and phones"]
  B --> C["3. Pre-commitment lock<br/>prediction + confidence"]
  C --> D{"mode replay<br/>or no free key?"}
  D -->|yes| R["Fixture Replay<br/>public/fixture-replay.json<br/>isRecordedReplay true"]
  D -->|no, mode live| E["4. Call 1 Groq Free<br/>openai/gpt-oss-20b<br/>quotes + 6 grades"]
  E -->|429 or 5xx| F["7. OpenRouter :free<br/>google/gemma-4-31b-it:free"]
  F -->|still failing| R
  E --> G["5. Substring verifier<br/>+ unique-participant counter"]
  F --> G
  G --> H["6. Call 2 Groq Free<br/>openai/gpt-oss-120b<br/>spans only, never full text"]
  H -->|429 or 5xx| I["OpenRouter :free for Call 2"]
  I -->|still failing| J["devilsAdvocate.status<br/>skipped_rate_limit"]
  H --> K["8. Calibration reveal<br/>+ locked founder gate"]
  J --> K
  R --> K
  K --> L{"canUnlockExport?"}
  L -->|no| K
  L -->|yes| M["9. Deterministic markdown<br/>zero third model call"]
```

Replay is a short-circuit, not a silent substitution. The response sets `mode: "replay"` and `isRecordedReplay: true`. The trace provider is `fixture-replay`. A live run that used the fallback sets `devilsAdvocate.status` to `fallback_used` or `skipped_rate_limit` and names the provider on the step trace.

## What each hop is allowed to do

| Hop | Code | Input it may see | Output |
| :--- | :--- | :--- | :--- |
| Validate | Zod on `AnalyzeRequest` | The POST body | `400` with `{ error, code }` or a typed request |
| Redact | `src/lib/pii.ts` | Excerpt text | Redacted excerpts, `piiRedactionSummary` |
| Call 1 | `src/lib/llm.ts` | Redacted excerpts, hypothesis, segment. ≤ 5,500 input tokens. | `RawCandidateQuote[]`, contradiction candidates |
| Inject demo fake | `simulateHallucination` | One synthetic sentence, labeled | A quote the verifier must drop |
| Verify | `src/lib/verifier.ts` | Candidate quote vs redacted `excerpt.text` | `verifiedQuotes` with line and offsets, or `droppedQuotes` |
| Count | same verifier | `participantId` on excerpts and verified quotes | `SampleComposition`, including duplicates |
| Call 2 | `src/lib/llm.ts` | Hypothesis + verified spans only. Under 4,000 tokens. | `DevilsAdvocateOutput` |
| Calibrate | `computeCalibration()` | Locked `preCommitment` + composition | `CalibrationAssessment` |
| Unlock | `src/lib/export.ts` | Response + partial `FounderRuling` | `{ unlocked, missingReasons }` |
| Export | `renderDecisionBriefMarkdown()` | Response + complete ruling | Markdown string. No network. |

`usage.estimatedCostUsd` is the literal `0`. `totalLlmCalls` is 0 on Replay, otherwise 2 unless a step was skipped.

## Models and isolation

Groq free-tier tokens-per-minute are tight and are isolated **per model**. Call 1 and Call 2 therefore use different model ids (`openai/gpt-oss-20b` and `openai/gpt-oss-120b`) and never run in parallel. Call 2 does not receive the transcripts, so a single critique stays inside an ~8K TPM bucket. Planning assumption, confirmed against Groq’s console on deploy day because Groq’s own docs have disagreed on free RPM/RPD: about 10 requests/minute, 100 requests/day, 8K tokens/minute, 200K tokens/day, **per model**. Cached tokens do not count. Day reset is midnight UTC. A 429 includes `Retry-After`.

OpenRouter `:free` is a shared pool of about 20 requests/minute and 50 requests/day if the account has not purchased credits. Purchasing credits is forbidden. The fallback model string is hardcoded to `google/gemma-4-31b-it:free`. A response id that does not end in `:free` is treated as a failure, not as a success.

## Failure-mode matrix

| Condition | What the founder sees | What we refuse to do |
| :--- | :--- | :--- |
| `mode: "replay"`, or no Groq key and the `fixtureId` is bundled | Instant board from `public/fixture-replay.json`. Banner says recorded replay. `droppedQuotes` has at least one entry on every shipped pack. | Label it as live inference. |
| Unknown `fixtureId` and no key | Error response, not a made-up analysis. | Invent quotes. |
| Zod rejection (`400`) | `error` and `code`. No model call. | Call Groq “to be helpful.” |
| Call 1 returns 429 or 5xx | Trace step `extract_and_grade` goes to `openrouter-free`. If that also fails, fall through to Fixture Replay when `fixtureId` matches, still flagged as replay. | Loop retries until the daily cap is gone. One fallback attempt, then stop. |
| Call 1 JSON is not a substring of the excerpt | Quote appears under dropped, with `dropReason` (for example `Exact substring not found in INT-03`). It is excluded from counts. | Promote it because the grade “sounds right.” |
| `simulateHallucination: true` | One extra red drop whose text was injected by our code, not by the founder. | Hide the injection. The trace or drop reason must say it was the demo fake. |
| Paraphrase of a real sentence | Dropped, or never proposed. The founder can still read the excerpt. | Fuzzy-match our way into a false citation. |
| Duplicate `participantId` | `duplicateParticipantsDetected` lists excerpt count and quote count. `uniqueParticipants` stays 1 for that person. | Count quotes as if they were independent interviews. |
| Call 2 returns 429/5xx and OpenRouter also fails | `status: "skipped_rate_limit"`, `note` explains it. Board of verified quotes remains. Ruling and export still work. | Block the founder because the critic is down. |
| Call 2 returns a competing explanation | Shown as the model’s objection, not as a fact. | Auto-pick Test / Proceed / Park. |
| Founder tries to export early | `canUnlockExport` returns `unlocked: false` and `missingReasons`. | Render the brief anyway. |
| `proceed_with_rationale` while `hardEvidenceRatio < 0.4` or `hardSupportingUniqueParticipants < 2` | `requiresOverrideJustification` is true. A typed `overrideJustification` is required, and it is printed beside the model’s read. | Accept a click as a rebuttal. |
| Provider timeout inside the 60s Vercel window | Same as 5xx: fallback, then replay or skipped critic. | Leave a spinner with no trace. |
| Founder pastes an email or a phone number | `redactedCount` increments. Models see the placeholder, not the raw value. | Store the raw value. We have nowhere to store it. |
| Someone sets a paid OpenAI, Anthropic, Mistral, or Hugging Face key in the environment | Unused. The client only knows Groq, the `:free` OpenRouter id, and the replay file. | Route “just this once” to a paid API. |

## Out of process, on purpose

No URL fetcher, so there is no SSRF surface. No PDF parser. No vector database. No calendar, CRM, or SMTP. No image model, no speech-to-text, no embeddings. No Gemini grounding and no Groq `browser_search`. Those are product decisions, not missing features. They are how the run stays inside free quotas and how a judge can finish without an account.

## Deploy shape

- **Local:** `next dev`. API routes run in the same Node process.
- **Judges:** Vercel Hobby, `vercel.json` `maxDuration: 60` on `src/app/api/**/*.ts`. Static `fixture-replay.json` is served from `public/`.
- **Secrets:** `GROQ_API_KEY` and `OPENROUTER_API_KEY` only, server-side. The health route returns booleans.
- **State:** the ruling lives in the page. Refresh behavior is a UI concern; the server does not remember the previous founder.

## Reading the trace

Every `AnalyzeResponse.trace[]` entry is one of `pii_redact`, `extract_and_grade`, `verify_citations`, `count_participants`, `devils_advocate`. Status is `ok`, `fallback`, `skipped`, or `deterministic`. Provider is `deterministic`, `groq-free`, `openrouter-free`, or `fixture-replay`. The frugality line on screen is `usage.totalLlmCalls`, `totalInputTokens`, `totalOutputTokens`, and `$0.00`. Publish those fields from a real run in the time-saved report. Do not replace them with the design budget.
