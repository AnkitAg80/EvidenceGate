# Devpost page — ready to paste

Paste the sections below into the English Devpost project page. All links and measurements are filled in (zero remaining placeholders):

- Demo video: `https://youtu.be/ueM6ehgrXrg` — public, **≤ 3:00**, Live mode run matching `docs/DEMO_VIDEO_SCRIPT.md`.

Token counts below are the 18 December 2026 live measurement. The time-saved section is a separate engineering estimate. `benchmark/benchmark_results.csv` is header-only. Do not type clocked minutes into it.

- Try it: `https://factseal.vercel.app/` — spine defaults to Replay (0 calls, $0.00). `GET /api/health` on 18 December 2026 returned `groqConfigured: true` and `openrouterConfigured: true`, so **Live** is real free-tier inference at $0.00.
- Source: `https://github.com/AnkitAg80/EvidenceGate` — this repo, public, no `.env.local`.

---

## Project name

FactSeal

## Tagline

Lock what you believe about a customer interview, then see how much of it was compliments.

## Elevator pitch

FactSeal is a two-call agent for one early-stage founder step: deciding whether 6–8 discovery interviews actually support a feature bet. You lock a prediction and a confidence before any result appears. A free Groq model extracts quotes and grades them as past behavior, workarounds, commitments, opinions, compliments, or hypotheticals. Deterministic code drops any quote that is not in the transcript, counts unique people so one loud voice is not a crowd, and a second free model argues against your hypothesis. Export stays sealed until you choose Test next, Proceed (with a written reason), or Park, name an assumption from this run, write what evidence would change your mind, and sign your name. Judges can run the whole path in Replay at zero model calls. The same public deploy can run Live on the free tier at $0.00.

## About — paste from here

### The problem

Founders leave customer calls with a notebook full of “love it” and “we’d totally use that,” then schedule a sprint. Separating what someone **did** from what they said to be polite, and noticing that the same person said it twice, is the hour that should happen before anyone writes code. Generic summarizers skip that hour and hand back action items.

### What it does

FactSeal runs one workflow:

1. You enter one hypothesis, one segment, and the excerpts (or you load the synthetic pack **Clinic Auto-Reports**).
2. You lock **Survived**, **Inconclusive**, or **Invalidated** and a confidence from 0 to 100. The board is still hidden. The button is **Lock belief & run audit**.
3. Call 1 (`openai/gpt-oss-20b` on Groq’s free tier) proposes quotes and Mom-Test grades. Replay skips this call.
4. Our code checks every quote as a substring, assigns line numbers, drops misses in red, and counts unique `participantId`s.
5. Call 2 (`openai/gpt-oss-120b`) sees only the verified spans and states the best reason you are wrong, plus one cheap disconfirming experiment.
6. A calibration line compares your locked confidence with the mix of hard evidence and compliments.
7. You rule. The markdown brief exports only after the decision, a challenged assumption from this run, a falsification sentence, and your name. Proceed also needs a rationale. Proceeding on thin evidence (`hardEvidenceRatio < 0.4` or fewer than two people with hard support) also needs an override sentence. There is no third model call and no email.

If Groq returns 429, we try one OpenRouter free model (`google/gemma-4-31b-it:free`) and then a clearly labeled Fixture Replay. The spine **defaults to Replay** even though the public project has free keys configured. Replay is never presented as a fresh inference.

### Who it is for

An early-stage founder, including a student founder, who already has a handful of interviews and is about to commit a build sprint. It is not a CRM, not a call recorder, and not a grant or pitch-deck tool.

### How to try it (free)

- **Live judge link:** https://factseal.vercel.app/
- Open the link. The run mode is **Replay**. Load **Clinic Auto-Reports**, lock a prediction, turn on **Plant a fake quote**, and try to export before you rule. That path is 0 model calls and $0.00. The evidence banner reads `Recorded fixture replay · 0 model calls · $0.00`. Each quote shows `Why <grade>:` without opening Override. **AI trace** (desktop) or the **REPLAY** button (phone) opens **Run log** / **AI trace**.
- Optional: switch the spine to **Live**. The public project’s free Groq and OpenRouter keys are configured (`groqConfigured: true`, `openrouterConfigured: true`). Still $0.00. Do not paste real personal data. Do not add a card.
- **Health check:** `https://factseal.vercel.app/api/health` returns `status: "ok"`, both provider booleans `true`, `replayAvailable: true`, and the three model ids. It does not reveal secrets.
- **Code:** https://github.com/AnkitAg80/EvidenceGate
- Local: `npm install`, `npm run dev`, leave `.env.local` unset for Replay only. Instructions are in `README.md`. `vercel.json` sets API routes to 60 seconds on the Hobby plan.

### Human checkpoint

The agent extracts, verifies, counts, and argues. The founder:

- locks a prediction **before** seeing grades (**Lock belief & run audit**),
- may override a grade only in writing (button **Override**, reason required; both grades stay on the brief). The schema has `founderDismissed`; the screen has no dismiss control,
- chooses **Test next**, **Proceed**, or **Park**,
- names at least one assumption from this run,
- writes the falsification condition,
- signs their name.

Proceeding when hard evidence is thin (`hardEvidenceRatio < 0.4` or fewer than two unique people with hard supporting quotes) requires an extra justification, separate from the rationale. Test next and Park do not. Details: `docs/HUMAN_JUDGMENT.md`.

### Time saved

This is an engineering estimate, not a clocked study. The full before/after table is `docs/TIME_SAVED_REPORT.md`.

A careful manual pass on 6–8 discovery excerpts — tag quotes, check they are verbatim, dedupe speakers, separate hard behavior from compliments, steelman the counter-case, write the falsification brief — is about **35–50 minutes**. The same batch in FactSeal, including the mandatory human checkpoint, is about **10–15 minutes**. The reasonable saving is about **25–35 minutes per interview batch, about a 60–70% reduction**. The duplicate-speaker and compliment traps are on the board (**Voices**, grades, calibration arc), which is the quality side of the estimate.

The crossed blind protocol in `benchmark/TIME_SAVED_PROTOCOL.md` is specified and **has not been run**. `benchmark/benchmark_results.csv` ships with a header row and no data rows. We did not invent tester minutes, recall scores, or planted-signal hit rates. When human runs exist, they replace this estimate; they do not get back-filled from it. The protocol’s own pre-registered expectation (manual 25–40 min, tool 8–15 min) is also not a result.

### AI disclosure (short)

| | |
| :--- | :--- |
| Runtime, Replay (the default, including on the public URL) | No model. 0 calls. $0.00. Recorded JSON. |
| Runtime, Live (toggle; keys are configured on factseal.vercel.app) | Groq Free `openai/gpt-oss-20b` (extract), then Groq Free `openai/gpt-oss-120b` (devil’s advocate). `estimatedCostUsd: 0`. |
| Measured live run, 18 Dec 2026, `POST /api/analyze`, Clinic Auto-Reports, Live, fake-quote on, Survived 82% | HTTP 200 in 4,104 ms. `isRecordedReplay: false`. 2 calls. 2,202 in + 2,180 out = **4,382 tokens**. Call 1: 1,758 ms, 1,476/1,477, `openai/gpt-oss-20b`, `ok`. Call 2: 1,710 ms, 726/703, `openai/gpt-oss-120b`, `ok`. 15 verified, 2 dropped, 4 people, hard ratio 0.2, critic `completed`, signal `contradicted`. |
| If both free providers refuse | Labeled fixture replay, `isRecordedReplay: true`, `$0.00`. Seen the same day: Groq HTTP 400, then OpenRouter `:free` HTTP 429. No paid model. |
| Fallback | OpenRouter `google/gemma-4-31b-it:free` only, then labeled replay or a skipped critic. |
| Not used | Mistral direct API (402), Hugging Face Inference (no free credits), Gemini Search grounding (paid query risk), Groq `browser_search` (not guaranteed $0), OpenAI, Anthropic, purchased credits. |
| Build-time only | Antigravity / Neon, Codex, Kiro CLI Opus 5.5, Grok 4.7. Not called when you press Run. |
| Libraries | Next.js 15, React 19, React DOM, Framer Motion, Tailwind CSS v4, Zod, Lucide, TypeScript, Vitest. |

Full statement: `docs/AI_DISCLOSURE.md`. Health JSON from the public deploy: `groqConfigured: true`, `openrouterConfigured: true`, `replayAvailable: true`.

### Architecture

![FactSeal Architecture](architecture.svg)

SVG for Devpost upload: `docs/architecture.svg`. Editable drawing: `docs/architecture.excalidraw`. Written companion with the failure matrix: `docs/ARCHITECTURE.md`.

Intake → PII redactor → pre-commitment lock → (Replay short-circuit, or Groq 20B) → substring verifier and unique-participant counter → Groq 120B → OpenRouter `:free` on 429/5xx → calibration and locked ruling → deterministic markdown export.

### Responsible AI

Synthetic demo data. No server database. The browser keeps the session in `localStorage` under `factseal:session:v1` until Reset. Emails, URLs, IBANs, Luhn card numbers, and phone numbers are stripped before any model call. Judges who stay on Replay send nothing to Groq. Live on the public URL uses the project’s free keys, so real interviews do not belong there. Limits: six people is not a market, we cannot detect lying, a paraphrase fails the citation check on purpose, one speaker cannot count as many. Quota failures are labeled. Full write-up: `docs/RESPONSIBLE_AI.md`.

### Demo video

https://youtu.be/ueM6ehgrXrg

The video shows the FactSeal introduction, pre-commitment lock, live free-tier run (`gpt-oss-20b` + `gpt-oss-120b`), a red dropped quote under **Caught**, on-row model reasoning, the compliment and duplicate-speaker reveal (`P1 ×2`, `P3 ×2`), a sealed export, the falsification sentence, the unlock, and the **$0.00** Live run trace. Script: `docs/DEMO_VIDEO_SCRIPT.md`.

### Built with

Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Zod, Vitest, Groq free tier, OpenRouter free models, Vercel Hobby.

### Links

- Try it: https://factseal.vercel.app/
- Source: https://github.com/AnkitAg80/EvidenceGate
- Video: https://youtu.be/ueM6ehgrXrg

---

## Checklist before pressing Submit

Official cutoff we treat as hard: **18 December 2026, 17:00 Europe/Paris**. The Devpost widget also shows 17:00 EST. Submit against the Paris time.

| # | Devpost requirement | Ready when |
| ---: | :--- | :--- |
| 1 | English project page | Ready — this file, zero open placeholders |
| 2 | Public video ≤ 3 minutes, checkpoint visible | Ready — https://youtu.be/ueM6ehgrXrg |
| 3 | Judges can test at no cost | https://factseal.vercel.app/ — Replay by default; Live is free-tier at $0.00 |
| 4 | Public repo, install steps, no secrets in git | GitHub URL, `README.md` |
| 5 | Architecture diagram | `docs/architecture.svg` (and `docs/architecture.excalidraw`) |
| 6 | AI disclosure, runtime and build-time, plan, calls, measured tokens | `docs/AI_DISCLOSURE.md` and the short table (4,382 tokens on the 18 Dec live run) |
| 7 | Time-saved report | `docs/TIME_SAVED_REPORT.md` pasted above. Estimate, labeled. CSV unfilled. |
| 8 | Human judgment section | `docs/HUMAN_JUDGMENT.md` summarized above |
| 9 | Responsible AI | `docs/RESPONSIBLE_AI.md` summarized above |

Team of 2–4 enrolled students, each 18 or older, new work in the submission window. One prize per team. The judgment design is how we argue the Critical Thinking by Design award; the free replay and the labeled estimate are how we argue the rest of the rubric. Proof of enrollment is required only if we win, and it is not stored in this repo.
