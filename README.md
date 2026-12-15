# FactSeal

FactSeal is a free, two-call agent that stops a founder from treating polite customer interviews as proof. Paste 6–8 discovery excerpts and one feature or segment hypothesis. Lock what you believe **before** you see the board. The agent grades quotes as past behavior, workarounds, and commitments versus opinions, compliments, and hypotheticals, drops any quote that is not actually in the text, and counts unique people so one loud voice cannot look like a crowd. A second model argues the other side. You still make the sprint call.

The product does not email anyone, does not write the homepage, and does not spend money. A run is two free-tier model calls, or zero calls in Replay Mode.

**Hackathon:** [AI Agents for Founders Challenge — HETIC 2026](https://ai-agents-founders-hetic-26.devpost.com/)  
**Hard cutoff:** 18 December 2026, 17:00 Europe/Paris (CET).  
**Live app:** [https://factseal.vercel.app/](https://factseal.vercel.app/)  
**Repository:** [https://github.com/AnkitAg80/EvidenceGate](https://github.com/AnkitAg80/EvidenceGate)  
**Judge demo:** Replay Mode (default). No API key. No card. No install beyond a browser.

## The founder task

Early-stage founders already have notes from a handful of customer conversations. The repetitive job is not “summarize the meeting.” It is deciding whether those notes support **one** build bet, after separating what people did from what they said to be nice.

FactSeal covers that step only:

1. You state the hypothesis, the segment, and (optionally) what would prove you wrong.
2. You lock a prediction (`survived`, `inconclusive`, or `invalidated`) and a confidence from 0 to 100. The board stays hidden.
3. The pipeline grades and checks the excerpts.
4. You rule **Test next**, **Proceed with rationale**, or **Park**, name at least one assumption you are challenging, and write the evidence that would change your mind.
5. Only then can you export a markdown decision brief.

## How a run works

Shared request/response schemas are frozen in [`src/lib/types.ts`](src/lib/types.ts).

| Step | Who | What |
| :--- | :--- | :--- |
| Intake | Founder | Hypothesis, target segment, up to the synthetic packs’ 6 excerpts (or your own pasted text). |
| PII redactor | Deterministic | `redactExcerptsPII()` strips emails and phone-like numbers in the client preview and again on the server **before** any model call. |
| Pre-commitment | Founder | Prediction and confidence are stored with `lockedAt`. Results do not render first. |
| Call 1 | Groq Free `openai/gpt-oss-20b` | Strict JSON. Candidate quotes, a Mom-Test grade, a stance, contradictions. Input budget ≤ 5,500 tokens. |
| Verifier | Deterministic | Exact or normalized substring match, 1-based line number, character offsets. Unmatched quotes go to `droppedQuotes` and render as dropped, not as evidence. Unique participants and duplicate speakers are counted here, not by the model. |
| Hallucination demo | Deterministic | `simulateHallucination: true` injects one labeled fake quote **before** the verifier so judges can see it get dropped. |
| Call 2 | Groq Free `openai/gpt-oss-120b` | Sees the hypothesis and **verified spans only**, never the full transcripts. Returns a competing explanation, the strongest counter-case, fragile assumptions, and one disconfirming experiment. Budget under 4,000 tokens. |
| Fallback | OpenRouter `:free` or Replay | On 429/5xx, one hardcoded `google/gemma-4-31b-it:free` attempt. If Call 2 still fails, `devilsAdvocate.status` is `skipped_rate_limit` and you can still rule. If there is no key, or `mode` is `replay`, the server returns bundled `public/fixture-replay.json` with `isRecordedReplay: true`. Replay is never labeled as a fresh inference. |
| Calibration | Deterministic | Compares the locked prediction with the verified mix (hard evidence vs compliments, unique supporters). |
| Gate | Founder | Export stays locked until `canUnlockExport()` passes. |
| Export | Deterministic | `renderDecisionBriefMarkdown()`. No third model call. `usage.estimatedCostUsd` is `0`. |

Default judge pack: `clinic-auto-reports` (planted compliments, duplicated speaker `P1`, one buried contradiction). Two other synthetic packs ship beside it. Planted-signal notes are for judges and the benchmark, not a spoiler inside the run.

## Quickstart

Requires a current Node.js LTS and npm. Windows, macOS, and Linux are fine.

### Replay Mode (zero keys, this is the judge path)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Do not create `.env.local`. Load **clinic-auto-reports**, leave the run on Replay, lock a prediction, then rule the board.

Check the process without exposing secrets:

```bash
curl http://localhost:3000/api/health
```

`runtimeProviders.groqConfigured` and `openrouterConfigured` are booleans. `replayAvailable` stays `true`.

You can also `POST /api/analyze` with `"mode": "replay"` and `"fixtureId": "clinic-auto-reports"`. A missing key plus a known `fixtureId` takes the same path. The body still needs a valid `AnalyzeRequest` (hypothesis, segment, excerpts, and a `preCommitment`).

### Your own free Groq key (optional live run)

1. Create a free key at [console.groq.com](https://console.groq.com). Do not add a payment method.
2. Copy [`.env.example`](.env.example) to `.env.local`.
3. Set `GROQ_API_KEY`. Leave `OPENROUTER_API_KEY` empty unless you want the fallback.
4. Restart `npm run dev`.
5. Run Live on the synthetic pack. Do not paste real customer names, emails, or health details into a shared deploy. Groq’s free tier is a third-party processor. Replay never calls it.

Optional fallback: a free OpenRouter key used **only** for models whose id ends in `:free`. The server refuses any other id. Do not buy OpenRouter credits. A zero or negative balance can 402 even a `:free` model; Replay still works.

### One-click deploy (Vercel Hobby, $0)

The app is Next.js. [`vercel.json`](vercel.json) sets the API routes to 60 seconds, which is inside the Hobby limit. No database, no Redis, no paid integration.

1. Push this directory to a **public** Git host (required for judges; do not push `.env.local`).
2. Open:

   [https://vercel.com/new/clone?repository-url=https://github.com/AnkitAg80/EvidenceGate&env=GROQ_API_KEY,OPENROUTER_API_KEY&envDescription=Optional.%20Leave%20both%20empty%20to%20run%20Replay%20Mode%20at%20%240.&project-name=factseal&framework=nextjs](https://vercel.com/new)

3. Import on the **Hobby** plan. Do not attach Groq, OpenRouter, or Vercel billing that turns the runtime into a paid tier.
4. Leave both env vars empty for the public judge link. Judges then get Replay only, which is the intended free test.
5. Paste the deployment URL into the Devpost page where it says `https://factseal.vercel.app/`.

`GET /api/health` on that URL must return `replayAvailable: true`. If someone later adds a Groq key in the Vercel project, Live becomes available. The disclosure must match whatever is actually configured. Never put a key in the repo, the video, or a screenshot.

## Tests and checks

```bash
npm test          # vitest run — tests/**/*.test.ts
npm run typecheck # tsc --noEmit
npm run build     # next build
npm run lint      # next lint
```

The benchmark protocol and the measured minutes live in `benchmark/`, which this README does not invent. Until that table exists, the Devpost draft keeps the placeholder `[INSERT MEASURED BENCHMARK TABLE]`.

## Repo structure

```
evidence-gate/
├── README.md                   # This file
├── package.json
├── vercel.json                 # Hobby, 60s API window
├── .env.example                # Empty GROQ_API_KEY and OPENROUTER_API_KEY
├── src/
│   ├── app/                    # Next.js App Router UI + /api/analyze + /api/health
│   ├── components/
│   ├── data/fixtures.ts        # 3 synthetic packs; default clinic-auto-reports
│   └── lib/
│       ├── types.ts            # Frozen request/response types
│       ├── pii.ts              # redactTextPII, redactExcerptsPII
│       ├── verifier.ts         # substring check, lines, unique participants
│       ├── llm.ts              # Groq + :free guard + replay
│       └── export.ts           # canUnlockExport, markdown brief
├── public/fixture-replay.json  # Recorded AnalyzeResponse per fixtureId
├── tests/                      # Vitest
├── benchmark/                  # Time-saved protocol and results (measured, not guessed)
└── docs/
    ├── ARCHITECTURE.md
    ├── architecture.excalidraw
    ├── AI_DISCLOSURE.md
    ├── HUMAN_JUDGMENT.md
    ├── RESPONSIBLE_AI.md
    ├── DEVPOST_SUBMISSION.md
    └── DEMO_VIDEO_SCRIPT.md
```

## Submission map

| Devpost item | Where |
| :--- | :--- |
| English page | [`docs/DEVPOST_SUBMISSION.md`](docs/DEVPOST_SUBMISSION.md) |
| Demo script (≤ 2:50, under the 3:00 cap) | [`docs/DEMO_VIDEO_SCRIPT.md`](docs/DEMO_VIDEO_SCRIPT.md) |
| Free judge access | Replay Mode, locally or on Vercel, no key |
| Public repo | This tree. No secrets. |
| Architecture | [`docs/architecture.excalidraw`](docs/architecture.excalidraw), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| AI disclosure | [`docs/AI_DISCLOSURE.md`](docs/AI_DISCLOSURE.md) |
| Time saved | `benchmark/` once measured. Do not copy a guessed number into Devpost. |
| Human judgment | [`docs/HUMAN_JUDGMENT.md`](docs/HUMAN_JUDGMENT.md) |
| Responsible AI | [`docs/RESPONSIBLE_AI.md`](docs/RESPONSIBLE_AI.md) |

## What this is not

A market-research suite, a grant screener, a pitch-deck auditor, or an outbound emailer. One hypothesis. One board. One human ruling.
