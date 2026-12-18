# FactSeal

FactSeal is a free, two-call agent that stops a founder from treating polite customer interviews as proof. Paste 6–8 discovery excerpts and one feature or segment hypothesis. Lock what you believe **before** you see the board. The agent grades quotes as past behavior, workarounds, and commitments versus opinions, compliments, and hypotheticals, drops any quote that is not actually in the text, and counts unique people so one loud voice cannot look like a crowd. A second model argues the other side. You still make the sprint call.

The product does not email anyone, does not write the homepage, and does not spend money. A live run is two free-tier model calls. Replay Mode is zero calls. `usage.estimatedCostUsd` is `0` either way.

![FactSeal Architecture](docs/architecture.svg)

**Hackathon:** [AI Agents for Founders Challenge — HETIC 2026](https://ai-agents-founders-hetic-26.devpost.com/)  
**Hard cutoff:** 18 December 2026, 17:00 Europe/Paris (CET).  
**Live app:** [https://factseal.vercel.app/](https://factseal.vercel.app/)  
**Demo video:** [https://youtu.be/ueM6ehgrXrg](https://youtu.be/ueM6ehgrXrg)  
**Repository:** [https://github.com/AnkitAg80/EvidenceGate](https://github.com/AnkitAg80/EvidenceGate)  
**Judge demo:** open the live app. The spine defaults to **Replay** (0 calls, $0.00). No account, no card, no install. The same deploy has free-tier Groq and OpenRouter keys configured, so the **Live** toggle runs real free-tier inference, still at $0.00. Confirm with `GET /api/health` (both `runtimeProviders` booleans are `true` on the public project).

## The founder task

Early-stage founders already have notes from a handful of customer conversations. The repetitive job is not “summarize the meeting.” It is deciding whether those notes support **one** build bet, after separating what people did from what they said to be nice.

FactSeal covers that step only:

1. You state the hypothesis, the segment, and (optionally) what would prove you wrong.
2. You lock a prediction (`survived`, `inconclusive`, or `invalidated`) and a confidence from 0 to 100. The board stays hidden.
3. The pipeline grades and checks the excerpts.
4. You rule **Test next**, **Proceed**, or **Park**, name at least one assumption from this run, write the evidence that would change your mind, and sign your name.
5. Only then can you export a markdown decision brief.

## How a run works

Shared request/response schemas are in [`src/lib/types.ts`](src/lib/types.ts). The pipeline drawing is [`docs/architecture.svg`](docs/architecture.svg). The editable source is [`docs/architecture.excalidraw`](docs/architecture.excalidraw). Failure modes are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

| Step | Who | What |
| :--- | :--- | :--- |
| Intake | Founder | Hypothesis, target segment, and excerpts. The three synthetic packs each ship 6 excerpts. |
| PII redactor | Deterministic | `redactExcerptsPII()` strips URLs, emails, IBANs, Luhn-valid card numbers, and phone-like numbers in the client preview and again on the server **before** any model call. |
| Pre-commitment | Founder | Prediction and confidence are stored with `lockedAt`. Results do not render first. The button is **Lock belief & run audit**. |
| Call 1 | Groq Free `openai/gpt-oss-20b` | Strict JSON. Candidate quotes, a Mom-Test grade, a stance, contradictions. Input budget ≤ 5,500 tokens. |
| Verifier | Deterministic | Exact or normalized substring match, 1-based line number, character offsets. Unmatched quotes go to `droppedQuotes` and render as dropped, not as evidence. Unique participants and duplicate speakers are counted here, not by the model. |
| Hallucination demo | Deterministic | The **Plant a fake quote** toggle sets `simulateHallucination: true` and injects one labeled fake quote **before** the verifier so judges can see it get dropped. |
| Call 2 | Groq Free `openai/gpt-oss-120b` | Sees the hypothesis and **verified spans only**, never the full transcripts. Returns a competing explanation, the strongest counter-case, fragile assumptions, and one disconfirming experiment. Budget under 4,000 tokens. |
| Fallback | OpenRouter `:free` or Replay | On 429/5xx, one hardcoded `google/gemma-4-31b-it:free` attempt. If Call 2 still fails, `devilsAdvocate.status` is `skipped_rate_limit` and you can still rule. If `mode` is `replay`, or if neither free key is configured and `fixtureId` is known, the server returns bundled `public/fixture-replay.json` with `isRecordedReplay: true`. Replay is never labeled as a fresh inference. |
| Calibration | Deterministic | Compares the locked prediction with the verified mix (hard evidence vs compliments, unique supporters). |
| Gate | Founder | Export stays locked until `canUnlockExport()` passes. |
| Export | Deterministic | `renderDecisionBriefMarkdown()`. No third model call. `usage.estimatedCostUsd` is `0`. |

Default judge pack: **Clinic Auto-Reports** (`clinic-auto-reports`): planted compliments, duplicated speakers `P1` and `P3`, one buried contradiction. Two other synthetic packs ship beside it (`freelance-tax-copilot`, `dev-pr-reviewer`). Planted-signal notes are for judges and the benchmark, not a spoiler inside the run.

## Quickstart

Requires a current Node.js LTS and npm. Windows, macOS, and Linux are fine. Scripts in `package.json`: `dev`, `build`, `start`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`). There is no `lint` script. `next lint` was removed because it exits 1 with no ESLint config.

### Replay Mode (zero calls, this is the default judge path)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Do not create `.env.local` if you want Replay only. Load **Clinic Auto-Reports**, leave the spine on **Replay**, lock a prediction, then rule the board.

Check the process without exposing secrets:

```bash
curl http://localhost:3000/api/health
```

`runtimeProviders.groqConfigured` and `openrouterConfigured` are booleans. `replayAvailable` stays `true`. With no local keys both booleans are `false`, and Replay still works.

You can also `POST /api/analyze` with `"mode": "replay"` and `"fixtureId": "clinic-auto-reports"`. A missing key plus a known `fixtureId` takes the same path. The body still needs a valid `AnalyzeRequest` (hypothesis, segment, excerpts, and a `preCommitment`).

On the public deploy, checked 18 December 2026, `GET https://factseal.vercel.app/api/health` returns:

```json
{"status":"ok","runtimeProviders":{"groqConfigured":true,"openrouterConfigured":true},"replayAvailable":true,"models":{"extractor":"openai/gpt-oss-20b","critic":"openai/gpt-oss-120b","fallback":"google/gemma-4-31b-it:free"}}
```

The page still opens in Replay. Judges who stay there make zero model calls. Judges who switch the spine to **Live** hit the project’s free-tier keys. Cost on either path is $0.00. Do not add a payment method.

On **02 Evidence**, Replay shows `Recorded fixture replay · 0 model calls · $0.00`. Live shows `Live · N calls · X tok · $0.00`. Each quote row shows `Why <grade>:` and the model’s reason without opening **Override**. The desktop spine has an **AI trace** button. On a phone, the **REPLAY** / **LIVE** button opens the same drawer (`Run log` / `AI trace`, calls, tokens in and out, `$0.00`, pipeline, privacy, Equal Access policy).

One measured public live run on 18 December 2026 (`clinic-auto-reports`, Live, planted fake quote, Survived at 82) returned HTTP 200 in 4,104 ms: 2 Groq Free calls, 2,202 input tokens, 2,180 output tokens, 4,382 total, `$0.00`, 15 verified quotes, 2 dropped, 4 people, hard-evidence ratio 0.2, critic `completed`, signal `contradicted`. An earlier local attempt the same day got Groq HTTP 400 and OpenRouter HTTP 429 and fell back to the labeled replay at `$0.00`. The numbers are in [`docs/AI_DISCLOSURE.md`](docs/AI_DISCLOSURE.md). The bundled clinic replay is a different board: 16 verified quotes, 1 dropped quote in the file, stored ratio 0.12. A Replay response recomputes 2/16 = 0.125 (the screen rounds that to 13%).

### Your own free Groq key (optional local live run)

1. Create a free key at [console.groq.com](https://console.groq.com). Do not add a payment method.
2. Copy [`.env.example`](.env.example) to `.env.local`.
3. Set `GROQ_API_KEY`. Leave `OPENROUTER_API_KEY` empty unless you want the fallback.
4. Restart `npm run dev`.
5. Run Live on the synthetic pack. Do not paste real customer names, emails, or health details into a shared deploy. Groq’s free tier is a third-party processor. Replay never calls it.

Optional fallback: a free OpenRouter key used **only** for the hardcoded id `google/gemma-4-31b-it:free`. The server refuses any other id. Do not buy OpenRouter credits. A zero or negative balance can 402 even a `:free` model; Replay still works.

### One-click deploy (Vercel Hobby, $0)

The app is Next.js. [`vercel.json`](vercel.json) sets `src/app/api/**/*.ts` to `maxDuration` 60, which is inside the Hobby limit. No database, no Redis, no paid integration.

1. Push this directory to a **public** Git host (required for judges; do not push `.env.local`).
2. Import with the Hobby plan from this clone link (leave the env vars empty for a Replay-only project, or set free-tier keys if you want Live):

   [Deploy FactSeal on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/AnkitAg80/EvidenceGate&env=GROQ_API_KEY,OPENROUTER_API_KEY&envDescription=Optional%20free-tier%20keys.%20Empty%20means%20Replay%20only.%20The%20published%20factseal%20project%20has%20both%20free%20keys%20set.%20Do%20not%20add%20a%20card.&project-name=factseal&framework=nextjs)

3. Stay on the **Hobby** plan. Do not attach Groq, OpenRouter, or Vercel billing that turns the runtime into a paid tier.
4. The published judge project at [https://factseal.vercel.app/](https://factseal.vercel.app/) already has both free-tier keys set. A fresh clone with both vars empty is Replay-only, which is also a valid free test. `GET /api/health` must return `replayAvailable: true`. Match the disclosure to the booleans you actually get.
5. Never put a key in the repo, the video, or a screenshot.

## Tests and checks

```bash
npm test          # vitest run — tests/**/*.test.ts
npm run typecheck # tsc --noEmit
npm run build     # next build
```

Time saved is an engineering estimate in [`docs/TIME_SAVED_REPORT.md`](docs/TIME_SAVED_REPORT.md): about 35–50 minutes by hand versus about 10–15 minutes with FactSeal, including the human checkpoint. The crossed blind protocol in `benchmark/TIME_SAVED_PROTOCOL.md` is specified and has not been run. `benchmark/benchmark_results.csv` has a header and no data rows. This README does not invent those minutes into measurements.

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
│       ├── types.ts            # Request/response types
│       ├── pii.ts              # redactTextPII, redactExcerptsPII
│       ├── verifier.ts         # substring check, lines, unique participants
│       ├── llm.ts              # Groq + :free guard + replay
│       └── export.ts           # canUnlockExport, markdown brief
├── public/fixture-replay.json  # Recorded AnalyzeResponse per fixtureId
├── tests/                      # Vitest
├── benchmark/                  # Blind protocol + empty results CSV
└── docs/
    ├── ARCHITECTURE.md
    ├── architecture.svg
    ├── architecture.excalidraw
    ├── AI_DISCLOSURE.md
    ├── HUMAN_JUDGMENT.md
    ├── RESPONSIBLE_AI.md
    ├── TIME_SAVED_REPORT.md
    ├── DEVPOST_SUBMISSION.md
    └── DEMO_VIDEO_SCRIPT.md
```

## Submission map

| Devpost item | Where |
| :--- | :--- |
| English page | [`docs/DEVPOST_SUBMISSION.md`](docs/DEVPOST_SUBMISSION.md) |
| Demo script (≤ 2:50, under the 3:00 cap) | [`docs/DEMO_VIDEO_SCRIPT.md`](docs/DEMO_VIDEO_SCRIPT.md) |
| Free judge access | [https://factseal.vercel.app/](https://factseal.vercel.app/) — Replay by default; Live uses the project’s free-tier keys at $0.00 |
| Public repo | This tree. No secrets. |
| Architecture | [`docs/architecture.svg`](docs/architecture.svg), [`docs/architecture.excalidraw`](docs/architecture.excalidraw), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| AI disclosure | [`docs/AI_DISCLOSURE.md`](docs/AI_DISCLOSURE.md) |
| Time saved | [`docs/TIME_SAVED_REPORT.md`](docs/TIME_SAVED_REPORT.md) (estimate). Blind CSV is unfilled. |
| Human judgment | [`docs/HUMAN_JUDGMENT.md`](docs/HUMAN_JUDGMENT.md) |
| Responsible AI | [`docs/RESPONSIBLE_AI.md`](docs/RESPONSIBLE_AI.md) |

## What this is not

A market-research suite, a grant screener, a pitch-deck auditor, or an outbound emailer. One hypothesis. One board. One human ruling.
