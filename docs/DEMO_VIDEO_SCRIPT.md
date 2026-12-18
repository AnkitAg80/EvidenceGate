# Demo video script (Live mode)

**Spoken length:** ~2:40 at natural/TTS pace (2:52 max timeline; hard cap for HETIC is 3:00).  
**Where:** public YouTube or Vimeo. The Devpost field needs a public URL.  
**What you record:** https://factseal.vercel.app/ switched from **Replay** (default) to **Live** (free-tier Groq `openai/gpt-oss-20b` + `openai/gpt-oss-120b`, `$0.00`). Takes ~4 seconds per run.  
**Fixture:** pack tab **Clinic Auto-Reports** (`clinic-auto-reports`). Displayed hypothesis: “Independent dental and physio clinics will pay $199/month for automated weekly KPI email reports.” Six excerpts.  
**On camera:** one person, the founder. No keys, no terminal secrets, no real customer names.  
**Audio:** say the sentences in the SAY column (inline `[audio tags]` mark tone, pacing, and pauses — do not read bracketed tags aloud). Click during the DO column.

> **Audio tag key:** `[calm]` steady conversational pace · `[beat]` 0.5s pause · `[pause 1s]` 1s pause while UI settles · `[emphasize]` lean on the next phrase · `[slow]` articulate clearly · `[crisp]` brisk, matter-of-fact · `[warm close]` grounded, confident finish.

## Controls, as labeled in the UI

| Where | Exact label |
| :--- | :--- |
| Spine stages | **01 Predict**, **02 Evidence**, **03 Calibration**, **04 Ruling**. Before a run the caption reads **OPENS AFTER LOCK** (the string is “Opens after lock”, drawn in uppercase). |
| Run mode | Desktop: **replay** / **live** (CSS uppercase, teal dot on **live** when free keys are configured) plus an **AI trace** button under that row. Phone: a **REPLAY** or **LIVE** button that opens the same drawer. |
| Pack title | **Clinic Auto-Reports** |
| Toggle | **Plant a fake quote** |
| Run | **Lock belief & run audit** |
| Live pipeline stepper | **Redact PII** → **Call 1 · extract & grade** (`groq free · gpt-oss-20b`) → **Verify every quote verbatim** → **Call 2 · devil's advocate** (`groq free · gpt-oss-120b`) |
| Live frugality chip | **Live · 2 calls · X tok · $0.00** (teal chip at top of **02 Evidence**). |
| Evidence banner | **Verifier caught N fabricated quote(s)** and **Inspect caught →** |
| Evidence tabs | All, Hard, Noise, Against, **Caught** |
| Voices | **Voices**. Repeats render as `P1 ×2` and `P3 ×2` on this pack. |
| Quote row | `Why <grade>:` and the model’s reason, visible without opening **Override**. Example: `Why compliment:`. |
| Evidence CTA | **Measure the gap** |
| Calibration | The arc (locked belief vs hard evidence). Heading **The case against you** with badge **second model · completed**. **Exhibits · assumptions to challenge** lettered A, B, C. **Cheapest test that could prove you wrong**. CTA **Go to the ruling**. |
| Ruling | Wax seal. Checklist title **To break the seal**. Decisions **Test next**, **Proceed**, **Park**. |
| After unlock | **Copy Markdown** (then **Copied**), **.md**, **.json**. Files download as `factseal-<runId>.md` and `.json`. |
| AI trace drawer | Eyebrow **Run log**, title **AI trace**. Tag **Live run**, **LLM calls** (`2`), **Tokens in**, **Tokens out**, **Cost** `$0.00`, **Pipeline** (`groq-free · openai/gpt-oss-20b` and `openai/gpt-oss-120b`), **Privacy**, **Equal Access AI policy**. |

Planted facts you may rely on: compliments that are not behavior, `P1` on INT-01 and INT-04, `P3` on INT-03 and INT-06, one buried contradiction (KPI emails that were archived), and **Plant a fake quote** injects one guaranteed red drop (`SIMULATED_HALLUCINATION`) so the verifier catch is unmistakable on a live run.

The default prediction is already **Survived** and the dial starts at **80**. Move the dial to **82** on camera so the lock is an action.

## Shot-by-shot timeline (2:52 max · ~2:40 spoken)

| Time | DO | SAY |
| :--- | :--- | :--- |
| 0:00–0:15 | Full-screen shot of **FactSeal** on **01 Predict**. Slowly sweep cursor over the **FactSeal** brand mark and the 4-stage spine (**01 Predict** → **04 Ruling**). | `[calm]` “Early-stage founders often leave customer interviews full of polite compliments — and build the wrong sprint. `[beat]` `[emphasize]` This is FactSeal: a free AI evidence auditor that separates what customers actually did from what they said to be nice. `[beat]` `[slow]` And the agent never decides the sprint.” |
| 0:15–0:29 | **Clinic Auto-Reports** is already loaded (click to confirm if needed). Point at the hypothesis and the six excerpts. Do not open Evidence. | `[crisp]` “Here is Clinic Auto-Reports: six synthetic interviews. `[beat]` The bet is a $199 monthly KPI email. `[slow]` I have not seen the grades yet.” |
| 0:29–0:44 | Leave prediction on **Survived**. Drag/set the dial from **80** to **82**. Turn on **Plant a fake quote**. | `[calm]` “First, I commit before looking. `[emphasize]` Survived, 82 percent. `[beat]` And I plant one fake quote for the verifier to catch.” |
| 0:44–0:58 | Switch the spine toggle from **replay** to **live** (point at the teal ready dot). Press **Lock belief & run audit**. Watch the 4-step live stepper run (~4 seconds). | `[crisp]` “Replay is the default for judges at zero calls, `[beat]` but I’m switching to `[emphasize]` live mode — two free-tier Groq models, still zero dollars. `[beat]` Belief locked.” `[pause 1s]` |
| 0:58–1:18 | Land on **02 Evidence**. Point at the teal chip **Live · 2 calls · X tok · $0.00**. Point at **Verifier caught** and the struck-through line. Click **Caught**. Read the drop reason. | `[slow]` “Live run, two calls, zero dollars. `[beat]` This line is not in the transcript. `[emphasize]` Caught, in red, and out of the evidence count. If the checker cannot find it, it is not evidence.” |
| 1:18–1:38 | **Voices**. Point at **P1 ×2** and **P3 ×2**. Click **P1 ×2** (or click the **All** tab) so verified quote rows appear. Point at **Why compliment:** (or whichever grade is printed) without opening **Override**. Click one highlighted sentence in the transcript. | `[crisp]` “P1 speaks twice. So does P3. `[beat]` `[calm]` The model’s reasoning is right on the row. `[beat]` And clicking jumps straight to the exact line.” |
| 1:38–1:54 | Press **Measure the gap**. Point at the arc: locked **82%** against the hard-evidence percent, and the **point gap**. | `[pause 1s]` `[emphasize]` “I said 82. `[beat]` `[calm]` The arc is the gap against hard evidence. Most of what sounded like support is polite.” |
| 1:54–2:12 | Under **The case against you**, point at the badge **second model · completed** and **Exhibit A**. Then **Cheapest test that could prove you wrong**. Do not accept it. | `[calm]` “A second free model — `gpt-oss-120b` — saw only verified spans and argued the other side. `[beat]` `[crisp]` Below it: the cheapest test that could prove me wrong.” |
| 2:12–2:24 | Press **Go to the ruling** (or click **04 Ruling**). Show the wax seal and **To break the seal**. Copy Markdown is not there yet. | `[slow]` “The brief is sealed. `[beat]` `[emphasize]` I have not ruled, so nothing exports.” |
| 2:24–2:40 | Click **Test next**. Check assumption **A**. Type under **What evidence would change your mind?**: “I change my mind if two clinic owners who are not P1 show me a report they already pay for, this month.” Type a first name under **Signed by the founder**. | `[calm]` “Test next, not build. `[beat]` I marked one assumption from this run, `[crisp]` wrote what would change my mind, `[beat]` and signed it.” |
| 2:40–2:52 | The seal splits. Show **Copy Markdown**, **.md**, and **.json** and the brief’s top line (`Live workflow`), then click **AI trace** in the spine to end on **Live run**, **2 LLM calls**, exact token counts, **Cost $0.00**, and the free Groq/OpenRouter pipeline. | `[pause 1s]` `[warm close]` “Seal broken. The sprint is still mine. `[beat]` `[emphasize]` Two real-time, free-tier calls, verified by code — `[slow]` zero dollars.” |

## Copy-paste voiceover script (for TTS / Liam voice)

> Use blank lines for natural pauses between scenes. Phrases are tuned for clean TTS pronunciation (e.g., “live mode” and “real-time, free-tier calls” avoid the “liv” mispronunciation).

```text
Early-stage founders often leave customer interviews full of polite compliments, and build the wrong sprint. This is FactSeal: a free AI evidence auditor that separates what customers actually did from what they said to be nice. And the agent never decides the sprint.

Here is Clinic Auto-Reports: six synthetic interviews. The bet is a 199-dollar monthly KPI email. I have not seen the grades yet.

First, I commit before looking. Survived, 82 percent. And I plant one fake quote for the verifier to catch.

Replay is the default for judges at zero calls, but I'm switching to live mode — two free-tier Groq models, still zero dollars. Belief locked.

Live run, two calls, zero dollars. This line is not in the transcript. Caught, in red, and out of the evidence count. If the checker cannot find it, it is not evidence.

P1 speaks twice. So does P3. The model's reasoning is right on the row, and clicking jumps straight to the exact line.

I said 82. The arc is the gap against hard evidence. Most of what sounded like support is polite.

A second free model — GPT-OSS-120B — saw only verified spans and argued the other side. Below it: the cheapest test that could prove me wrong.

The brief is sealed. I have not ruled, so nothing exports.

Test next, not build. I marked one assumption from this run, wrote what would change my mind, and signed it.

Seal broken. The sprint is still mine. Two real-time, free-tier calls, verified by code — zero dollars.
```

## Shot rules

- Browser zoom so the locked button, the red quote, `P1 ×2`, the `Live · 2 calls · … · $0.00` chip, and the **AI trace** drawer are readable on a phone. Judges watch small.
- No typing of API keys. No `.env` file on screen. No DevTools headers or secrets.
- Verify the top of **02 Evidence** shows the **teal `Live · 2 calls`** chip (not the yellow `Recorded fixture replay` banner). If a take hits a temporary free-tier 429/fallback, wait a few seconds and re-record — never present a fallback replay take as a live run.
- Do not open a second product, a homepage generator, or a slide about the market.

## What the reviewer should be able to retell

1. What FactSeal is and what founder mistake it prevents (building a sprint off polite compliments).
2. The founder committed to 82% before seeing the board.
3. Live free-tier models ran (`gpt-oss-20b` + `gpt-oss-120b`), and a fabricated quote was dropped in red under **Caught**.
4. Compliments, on-row model reasoning, and duplicated speakers (`P1 ×2`, `P3 ×2`) were exposed with exact line highlights.
5. Export stayed sealed until a decision, an assumption from this run, a falsification sentence, and a signature existed.
6. The full live run took ~4 seconds, made 2 free-tier calls, and cost **$0.00** (visible in both the Evidence chip and **AI trace**).

If a cleaner take misses item 5, that take is unusable. The checkpoint is the point of the video.
