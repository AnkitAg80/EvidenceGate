# Architecture

FactSeal is one Next.js 15 App Router process. The browser holds the draft and the ruling. The server is stateless: it validates a request, redacts, calls at most two free models, checks the quotes with ordinary string code, and returns JSON. Nothing is written to a database.

![FactSeal Architecture](architecture.svg)

The SVG is the diagram to upload to Devpost and the one GitHub renders from the README. The editable drawing is [`architecture.excalidraw`](architecture.excalidraw) (open it at [excalidraw.com](https://excalidraw.com) via **Open** → the file). This page is the failure-mode companion. Both drawings are the same nine steps, the Replay short-circuit, and the locked human gate.

## Pipeline

```mermaid
flowchart TD
  A["1. Intake<br/>hypothesis, segment, excerpts"] --> B["2. Client PII redactor<br/>URL, email, IBAN, card, phone"]
  B --> C["3. Pre-commitment lock<br/>prediction + confidence"]
  C --> D{"mode replay, or<br/>no free key and known fixture?"}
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

The spine defaults to Replay even when keys exist. On 18 December 2026, `GET https://factseal.vercel.app/api/health` returned `groqConfigured: true` and `openrouterConfigured: true`. Choosing **Live** on that deploy takes the right-hand branch. Choosing **Replay** takes the left-hand branch and makes zero model calls.

Code path in `analyzeEvidence`: Replay loads when `mode === "replay"`, or when both keys are absent and `fixtureId` is set. If a Live extraction returns nothing and `fixtureId` matches a bundled pack, the server falls through to the same labeled replay.

## What each hop is allowed to do

| Hop | Code | Input it may see | Output |
| :--- | :--- | :--- | :--- |
| Validate | Zod on `AnalyzeRequest` | The POST body | `400` with `{ error, code }` or a typed request |
| Redact | `src/lib/pii.ts` | Excerpt text, labels, role, company size, and on the server the hypothesis text | Redacted excerpts, `piiRedactionSummary` (`URL`, `EMAIL`, `IBAN`, `CARD`, `PHONE`) |
| Call 1 | `src/lib/llm.ts` | Redacted excerpts, hypothesis, segment, optional falsifier. ≤ 5,500 input tokens. | `RawCandidateQuote[]`, contradiction candidates |
| Inject demo fake | `simulateHallucination` | One synthetic sentence, labeled `SIMULATED_HALLUCINATION` | A quote the verifier must drop |
| Verify | `src/lib/verifier.ts` | Candidate quote vs redacted `excerpt.text` | `verifiedQuotes` with line and offsets, or `droppedQuotes` |
| Count | same verifier | `participantId` on excerpts and verified quotes | `SampleComposition`, including duplicates |
| Call 2 | `src/lib/llm.ts` | Hypothesis + verified spans (`id`, `quote`) only. Under 4,000 tokens. | `DevilsAdvocateOutput` |
| Calibrate | `computeCalibration()` | Locked `preCommitment` + composition | `CalibrationAssessment` |
| Unlock | `src/lib/export.ts` `canUnlockExport()` | Response + partial `FounderRuling` | `{ unlocked, missingReasons }` |
| Export | `renderDecisionBriefMarkdown()` | Response + complete ruling | Markdown string. No network. JSON download is `{ analysis, ruling }`. |

`usage.estimatedCostUsd` is the literal `0`. `totalLlmCalls` counts every HTTP attempt: `0` on a clean Replay, `2` on the happy live path, and up to `4` if OpenRouter fallbacks fire on both stages.

`canUnlockExport` refuses to unlock until every applicable line below is true. The strings are the `missingReasons` in `src/lib/export.ts`:

1. `Select a decision.` The value must be `test_next`, `proceed_with_rationale`, or `park`.
2. `Review at least one challenged assumption from this run.` The id has to be on `analysis.devilsAdvocate.challengedAssumptions`.
3. `State what evidence would change your mind.`
4. `Add the founder's name.`
5. If the decision is `proceed_with_rationale`: `Explain why you are proceeding.`
6. If that decision is chosen and `calibration.requiresOverrideJustification` is true: `Justify proceeding despite weak evidence.`

`requiresOverrideJustification` is true only when `hardEvidenceRatio < 0.4` or `hardSupportingUniqueParticipants < 2`. A weak or contradicted signal does not, by itself, add the extra sentence. Test next and Park do not require a rationale or an override.

## Models and isolation

Groq free-tier tokens-per-minute are tight and are isolated **per model**. Call 1 and Call 2 therefore use different model ids (`openai/gpt-oss-20b` and `openai/gpt-oss-120b`) and never run in parallel. Call 2 does not receive the transcripts, so a single critique stays inside an ~8K TPM bucket. Planning assumption, confirmed against Groq’s console on deploy day because Groq’s own docs have disagreed on free RPM/RPD: about 10 requests/minute, 100 requests/day, 8K tokens/minute, 200K tokens/day, **per model**. Cached tokens do not count. Day reset is midnight UTC. A 429 includes `Retry-After`.

OpenRouter `:free` is a shared pool of about 20 requests/minute and 50 requests/day if the account has not purchased credits. Purchasing credits is forbidden. The fallback model string is hardcoded to `google/gemma-4-31b-it:free`. Before sending any OpenRouter request, `assertFreeOpenRouterModel()` refuses any model id that does not match the pinned `:free` id.

## Failure-mode matrix

| Condition | What the founder sees | What we refuse to do |
| :--- | :--- | :--- |
| `mode: "replay"`, or no free key and the `fixtureId` is bundled | Instant board from `public/fixture-replay.json`. Banner says recorded replay, `0 model calls`, `$0.00`. `droppedQuotes` has at least one entry on every shipped pack. | Label it as live inference. |
| `mode: "replay"` with an unknown `fixtureId` | HTTP `400` (`REPLAY_UNAVAILABLE`), not a made-up analysis. | Invent quotes. |
| `mode: "live"` with no free keys and an unknown or absent `fixtureId` | Empty verified board with an explicit warning and deterministic stand-in critic. | Invent quotes. |
| Zod rejection (`400`) | `error` and `code`. No model call. | Call Groq “to be helpful.” |
| Call 1 returns 429 or 5xx | Trace step `extract_and_grade` goes to `openrouter-free`. If that also fails, fall through to Fixture Replay when `fixtureId` matches, still flagged as replay. | Loop retries until the daily cap is gone. One fallback attempt, then stop. |
| Call 1 JSON is not a substring of the excerpt | Quote appears under the **Caught** tab, with `dropReason` (for example `Exact substring not found in INT-03`). It is excluded from counts. | Promote it because the grade “sounds right.” |
| `simulateHallucination: true` (**Plant a fake quote**) | One extra red drop whose text was injected by our code, not by the founder. | Hide the injection. The drop reason names the simulated quote. |
| Paraphrase of a real sentence | Dropped, or never proposed. The founder can still read the excerpt. | Fuzzy-match our way into a false citation. |
| Duplicate `participantId` | **Voices** shows `P1 ×2` when that person has two excerpts. `duplicateParticipantsDetected` lists excerpt count and quote count. `uniqueParticipants` stays 1 for that person. | Count quotes as if they were independent interviews. |
| Call 2 returns 429/5xx and OpenRouter also fails | `status: "skipped_rate_limit"`, with a deterministic stand-in assumption (`review-sample-support`) so the gate still has an id to review. Board of verified quotes remains. Ruling and export still work. | Block the founder because the critic is down. Pretend the stand-in was a second model. |
| Call 2 returns a competing explanation | Shown as **The case against you**, not as a fact. | Auto-pick Test / Proceed / Park. |
| Founder tries to export early | The wax seal stays up. `canUnlockExport` returns `unlocked: false` and `missingReasons`. The checklist is titled **To break the seal**. | Render the brief anyway. |
| `proceed_with_rationale` while `hardEvidenceRatio < 0.4` or `hardSupportingUniqueParticipants < 2` | `requiresOverrideJustification` is true. A typed `overrideJustification` is required, and it is printed beside the model’s read. The rationale is a separate required field. | Accept a click as a rebuttal. |
| Provider timeout inside the 60s Vercel window | Same as 5xx: fallback, then replay or skipped critic. | Leave a spinner with no trace. |
| Founder pastes an email, URL, IBAN, card, or phone number | `redactedCount` increments and the category is listed. Models see the placeholder, not the raw value. Names in prose are not in this regex. | Store the raw value on the server. We have nowhere to store it. The browser may still hold the session. |
| Someone sets a paid OpenAI, Anthropic, Mistral, or Hugging Face key in the environment | Unused. The client only knows Groq’s two ids, the `:free` OpenRouter id, and the replay file. | Route “just this once” to a paid API. |

## Out of process, on purpose

No URL fetcher, so there is no SSRF surface. No PDF parser. No vector database. No calendar, CRM, or SMTP. No image model, no speech-to-text, no embeddings. No Gemini grounding and no Groq `browser_search`. Those are product decisions, not missing features. They are how the run stays inside free quotas and how a judge can finish without an account.

## Deploy shape

- **Local:** `next dev`. API routes run in the same Node process.
- **Judges:** Vercel Hobby, `vercel.json` `maxDuration: 60` on `src/app/api/**/*.ts`. Static `fixture-replay.json` is served from `public/`.
- **Secrets:** `GROQ_API_KEY` and `OPENROUTER_API_KEY` only, server-side. The health route returns booleans, never the key. The published project has both booleans `true`. A fresh clone can leave both empty and stay on Replay.
- **State:** the ruling lives in the page and in `localStorage` under `factseal:session:v1`. The server does not remember the previous founder.

## Reading the trace

Every `AnalyzeResponse.trace[]` entry is one of `pii_redact`, `extract_and_grade`, `verify_citations`, `count_participants`, `devils_advocate`. Status is `ok`, `fallback`, `skipped`, or `deterministic`. Provider is `deterministic`, `groq-free`, `openrouter-free`, or `fixture-replay`. The frugality line on **02 Evidence** is `Recorded fixture replay · 0 model calls · $0.00` on Replay, with the subline “Bundled sample output, not a live AI run. Quote verification still runs live in code.” A live run shows `Live · N calls · X tok · $0.00`. Each quote row prints `Why <grade>:` and the model’s reason without opening **Override**. Desktop Spine has an **AI trace** button. On a narrow screen the **REPLAY** / **LIVE** button opens the same drawer: **Run log** / **AI trace**, `LLM calls`, `Tokens in`, `Tokens out`, `Cost` `$0.00`, **Pipeline**, **Privacy**, and **Equal Access AI policy**.

The measured public live run (18 December 2026, Clinic Auto-Reports, Live, planted fake quote, Survived at 82) is HTTP 200 in 4,104 ms, 2 Groq Free calls, 2,202 input tokens, 2,180 output tokens, 4,382 total, `$0.00`, `isRecordedReplay: false`. Step clocks: redact 0 ms; extract 1,758 ms (1,476/1,477); verify 2 ms; count 2 ms; critic 1,710 ms (726/703). An earlier local attempt the same day saw Groq HTTP 400 and OpenRouter HTTP 429 and returned the labeled replay. Full table: [`AI_DISCLOSURE.md`](AI_DISCLOSURE.md).
