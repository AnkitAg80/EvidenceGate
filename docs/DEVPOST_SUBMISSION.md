# Devpost page — ready to paste

Paste the sections below into the English Devpost project page. Do not remove the bracketed placeholders. Replace them only with real values.

- `https://factseal.vercel.app/` — Hobby deploy with **no** Groq key, Replay working.
- `https://github.com/AnkitAg80/EvidenceGate` — this repo, public, no `.env.local`.
- `[INSERT YOUTUBE OR VIMEO URL]` — public, **≤ 3:00**, script in `DEMO_VIDEO_SCRIPT.md` (the script itself is ≤ 2:50).
- `[INSERT MEASURED BENCHMARK TABLE]` — from `benchmark/benchmark_results.csv` after the protocol in `benchmark/TIME_SAVED_PROTOCOL.md` has been run. **If the CSV is empty, leave the placeholder. Do not type a minute count from memory.**

---

## Project name

FactSeal

## Tagline

Lock what you believe about a customer interview, then see how much of it was compliments.

## Elevator pitch

FactSeal is a two-call agent for one early-stage founder step: deciding whether 6–8 discovery interviews actually support a feature bet. You lock a prediction and a confidence before any result appears. A free Groq model extracts quotes and grades them as past behavior, workarounds, commitments, opinions, compliments, or hypotheticals. Deterministic code drops any quote that is not in the transcript, counts unique people so one loud voice is not a crowd, and a second free model argues against your hypothesis. Export stays locked until you choose Test next, Proceed (with a written reason), or Park, and you write what evidence would change your mind. Judges can run the whole path with zero API keys.

## About — paste from here

### The problem

Founders leave customer calls with a notebook full of “love it” and “we’d totally use that,” then schedule a sprint. Separating what someone **did** from what they said to be polite, and noticing that the same person said it three times, is the hour that should happen before anyone writes code. Generic summarizers skip that hour and hand back action items.

### What it does

FactSeal runs one workflow:

1. You enter one hypothesis, one segment, and the excerpts (or you load the synthetic pack `clinic-auto-reports`).
2. You lock `survived` / `inconclusive` / `invalidated` and a confidence from 0 to 100. The board is still hidden.
3. Call 1 (`openai/gpt-oss-20b` on Groq’s free tier) proposes quotes and Mom-Test grades.
4. Our code checks every quote as a substring, assigns line numbers, drops misses in red, and counts unique `participantId`s.
5. Call 2 (`openai/gpt-oss-120b`) sees only the verified spans and states the best reason you are wrong, plus one cheap disconfirming experiment.
6. A calibration line compares your locked confidence with the mix of hard evidence and compliments.
7. You rule. The markdown brief exports only after the ruling, a challenged assumption, and a falsification sentence. There is no third model call and no email.

If Groq returns 429, we try one OpenRouter free model (`google/gemma-4-31b-it:free`) and then a clearly labeled Fixture Replay. With no key at all, Replay is the whole product. Replay is never presented as a fresh inference.

### Who it is for

An early-stage founder, including a student founder, who already has a handful of interviews and is about to commit a build sprint. It is not a CRM, not a call recorder, and not a grant or pitch-deck tool.

### How to try it (free)

- **Live judge link (no account, no key):** https://factseal.vercel.app/
- Open the link, load **clinic-auto-reports**, stay on **Replay**, lock a prediction, turn on the dropped-quote demonstration, and try to export before you rule.
- **Health check:** `https://factseal.vercel.app/api/health` returns `replayAvailable: true` and does not reveal secrets.
- **Code:** https://github.com/AnkitAg80/EvidenceGate
- Local: `npm install`, `npm run dev`, do not set a key. Instructions are in `README.md`.
- Optional live models: your own free Groq key in `.env.local` or in Vercel env. Do not add a payment method. Do not paste real personal data into the public URL.

### Human checkpoint

The agent extracts, verifies, counts, and argues. The founder:

- locks a prediction **before** seeing grades,
- may override a grade only in writing (both grades stay on the brief),
- chooses Test next, Proceed with rationale, or Park,
- names at least one assumption they are willing to challenge,
- writes the falsification condition,
- signs their name.

Proceeding when hard evidence is thin (`hardEvidenceRatio < 0.4` or fewer than two unique people with hard supporting quotes) requires an extra justification. Details: `docs/HUMAN_JUDGMENT.md` in the repo.

### Time saved

We do not publish a number until we have clocked it.

**Protocol (run, do not estimate):** two builders, two synthetic packs of similar length, crossed so the person who hand-tagged a pack is not the person who “wins” it from memory. Clock starts when the excerpts are opened and stops when every planted issue has a written ruling (compliment pile, duplicate speaker, contradiction) plus a falsification sentence. Record whether each arm caught the planted signals. The agent arm includes reading the critic, not only waiting on the model.

**Result:**

[INSERT MEASURED BENCHMARK TABLE]

If the agent arm is faster and catches less, we will say so. A small measured saving beats a fictional large one.

### AI disclosure (short)

| | |
| :--- | :--- |
| Runtime, Replay | No model. $0.00. |
| Runtime, Live | Groq Free `openai/gpt-oss-20b` (extract), then Groq Free `openai/gpt-oss-120b` (devil’s advocate). 2 calls. Design budget about 6–9K tokens. `estimatedCostUsd: 0`. |
| Fallback | OpenRouter `google/gemma-4-31b-it:free` only, then labeled replay or a skipped critic. |
| Not used | Mistral direct API (402), Hugging Face Inference (no free credits), Gemini Search grounding (paid query risk), Groq `browser_search` (not guaranteed $0), OpenAI, Anthropic, purchased credits. |
| Build-time only | Antigravity / Neon, Codex, Kiro CLI Opus 5.5, Grok 4.7. Not called when you press Run. |
| Libraries | Next.js, React, Tailwind, Zod, Lucide, Vitest, TypeScript. |

Full statement: `docs/AI_DISCLOSURE.md`.

### Architecture

Excalidraw file in the repo: `docs/architecture.excalidraw`. Written companion with the failure matrix: `docs/ARCHITECTURE.md`.

Intake → client PII redactor → pre-commitment lock → Groq 20B → substring verifier and unique-participant counter → Groq 120B → OpenRouter `:free` or Replay fallback → calibration and locked ruling → deterministic markdown export.

### Responsible AI

Synthetic demo data. No server database. Browser-held ruling. Emails and phone numbers stripped before any model call. The public deploy does not need a key, so judges send us nothing to forward to Groq. Limits: six people is not a market, we cannot detect lying, a paraphrase fails the citation check on purpose, one speaker cannot count as many. Quota failures are labeled. Full write-up: `docs/RESPONSIBLE_AI.md`.

### Demo video

[INSERT YOUTUBE OR VIMEO URL]

The video shows the lock, a red dropped quote, the compliment and duplicate-speaker reveal, a disabled export, the falsification sentence, the unlock, and the $0 frugality line. Script: `docs/DEMO_VIDEO_SCRIPT.md`.

### Built with

Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest, Groq free tier, OpenRouter free models, Vercel Hobby.

### Links

- Try it: https://factseal.vercel.app/
- Source: https://github.com/AnkitAg80/EvidenceGate
- Video: [INSERT YOUTUBE OR VIMEO URL]

---

## Checklist before pressing Submit

Official cutoff we treat as hard: **18 December 2026, 17:00 Europe/Paris**. The Devpost widget also shows 17:00 EST. Submit against the Paris time.

| # | Devpost requirement | Ready when |
| ---: | :--- | :--- |
| 1 | English project page | This file, placeholders replaced |
| 2 | Public video ≤ 3 minutes, checkpoint visible | URL above, script followed |
| 3 | Judges can test at no cost | Vercel Replay link, empty keys |
| 4 | Public repo, install steps, no keys | GitHub URL, `README.md` |
| 5 | Architecture diagram | `docs/architecture.excalidraw` |
| 6 | AI disclosure, runtime and build-time, plan, calls | `docs/AI_DISCLOSURE.md` and the short table |
| 7 | Time-saved report | Placeholder replaced with the CSV, or explicitly “not yet measured” — never a fake minute |
| 8 | Human judgment section | `docs/HUMAN_JUDGMENT.md` summarized above |
| 9 | Responsible AI | `docs/RESPONSIBLE_AI.md` summarized above |

Team of 2–4 enrolled students, each 18 or older, new work in the submission window. One prize per team. The judgment design is how we argue the Critical Thinking by Design award; the timed protocol and the free replay are how we argue the rest of the rubric. Proof of enrollment is required only if we win, and it is not stored in this repo.
