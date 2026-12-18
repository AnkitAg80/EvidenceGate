# Demo video script

**Spoken length:** 2:50. Hard cap for HETIC is 3:00. Do not add a second feature to fill time.  
**Where:** public YouTube or Vimeo. The Devpost field needs a public URL.  
**What you record:** https://factseal.vercel.app/ in **Replay**. A local `npm run dev` with no `.env.local` is the same path. The spine must show Replay selected.  
**Fixture:** pack tab **Clinic Auto-Reports** (`clinic-auto-reports`). Displayed hypothesis: “Independent dental and physio clinics will pay $199/month for automated weekly KPI email reports.” Six excerpts.  
**On camera:** one person, the founder. No keys, no terminal secrets, no real customer names.  
**Audio:** say the sentences in the SAY column. Click during the DO column.

## Controls, as labeled in the UI

| Where | Exact label |
| :--- | :--- |
| Spine stages | **01 Predict**, **02 Evidence**, **03 Calibration**, **04 Ruling**. Before a run the caption reads **OPENS AFTER LOCK** (the string is “Opens after lock”, drawn in uppercase). |
| Run mode | Desktop: **replay** / **live** (CSS uppercase) plus an **AI trace** button under that row. Phone: a **REPLAY** or **LIVE** button that opens the same drawer. |
| Pack title | **Clinic Auto-Reports** |
| Toggle | **Plant a fake quote** |
| Run | **Lock belief & run audit** |
| Evidence banner | **Verifier caught N fabricated quote(s)** and **Inspect caught →** |
| Evidence tabs | All, Hard, Noise, Against, **Caught** |
| Voices | **Voices**. Repeats render as `P1 ×2` and `P3 ×2` on this pack. |
| Frugality line | **Recorded fixture replay · 0 model calls · $0.00**, then “Bundled sample output, not a live AI run. Quote verification still runs live in code.” A live chip would read `Live · N calls · X tok · $0.00`. |
| Quote row | `Why <grade>:` and the model’s reason, visible without opening **Override**. Example: `Why compliment:`. |
| Evidence CTA | **Measure the gap** |
| AI trace drawer | Eyebrow **Run log**, title **AI trace**. Then **Recorded replay** or **Live run**, **LLM calls**, **Tokens in**, **Tokens out**, **Cost** `$0.00`, **Pipeline**, **Privacy**, **Equal Access AI policy**. |
| Calibration | The arc (locked belief vs hard evidence). Heading **The case against you**. **Exhibits · assumptions to challenge** lettered A, B, C on this pack. **Cheapest test that could prove you wrong**. |
| Ruling | Wax seal. Checklist title **To break the seal**. Decisions **Test next**, **Proceed**, **Park**. |
| After unlock | **Copy Markdown** (then **Copied**), **.md**, **.json**. Files download as `factseal-<runId>.md` and `.json`. |

Planted facts you may rely on: compliments that are not behavior, `P1` on INT-01 and INT-04, `P3` on INT-03 and INT-06, one buried contradiction (KPI emails that were archived), and at least one recorded dropped quote. Turn on **Plant a fake quote** so a second red drop is unmistakable.

The default prediction is already Survived and the dial starts at 80. Move the dial to 82 on camera so the lock is an action.

| Time | DO | SAY |
| :--- | :--- | :--- |
| 0:00–0:10 | Face or the header. Point at **FactSeal**, the spine (**01 Predict** through **04 Ruling**), **replay**, and the **AI trace** button. | “This is the hour before I commit a sprint. The agent does not decide it.” |
| 0:10–0:24 | Click the pack **Clinic Auto-Reports**. Point at the hypothesis and the six excerpts. Do not open Evidence. | “Clinic Auto-Reports. Six synthetic interviews. The bet is a $199 monthly KPI email. I have not seen the grades.” |
| 0:24–0:40 | Leave prediction on **Survived**. Set the dial to **82**. Turn on **Plant a fake quote**. | “I commit first. Survived, 82 percent. And I plant one fake quote for the verifier to catch.” |
| 0:40–0:52 | Confirm the spine still says replay. Press **Lock belief & run audit**. | “Replay. Zero model calls, zero dollars. The belief locks as the audit runs.” |
| 0:52–1:12 | Land on **02 Evidence**. Point at **Recorded fixture replay · 0 model calls · $0.00**. Point at **Verifier caught** and the struck-through line. Click **Caught**. Read the drop reason. | “This line is not in the transcript. Caught, in red, and out of the evidence count.” |
| 1:12–1:32 | **Voices**. Point at **P1 ×2** and **P3 ×2**. On a quote row, point at **Why compliment:** (or whichever grade is printed) without opening **Override**. Click one highlighted sentence in the transcript. | “P1 speaks twice. So does P3. The reason is already on the row. The highlight is the exact line.” |
| 1:32–1:50 | Press **Measure the gap**. Point at the arc: locked 82 against the hard-evidence percent, and the point gap. | “I said 82. The arc is the gap against hard evidence. Most of what sounded like support is polite.” |
| 1:50–2:08 | Under **The case against you**, point at Exhibit A. Then **Cheapest test that could prove you wrong**. Do not accept it. | “The counter-case is recorded on Replay, and it is still an argument. This is the cheapest test that could prove me wrong.” |
| 2:08–2:20 | Open **04 Ruling**. Show the wax seal and **To break the seal**. Copy Markdown is not there. | “The brief is sealed. I have not ruled, so nothing exports.” |
| 2:20–2:40 | Click **Test next**. Check assumption A. Type: “I change my mind if two clinic owners who are not P1 show me a report they already pay for, this month.” Type a first name under **Signed by the founder**. | “Test next, not build. I marked one assumption from this run, I wrote what would change my mind, and I signed it.” |
| 2:40–2:50 | The seal splits. Show **Copy Markdown**, **.md**, and **.json**. Flash the brief’s top line (`Recorded fixture replay`), your sentence, and your name, then click **AI trace** in the spine to end on **0 LLM calls / $0.00**. | “Seal broken. The sprint is still mine. Replay was zero calls and zero dollars.” |

## Shot rules

- Browser zoom so the locked button, the red quote, `P1 ×2`, and the `$0.00` line are readable on a phone. Judges watch small.
- No typing of API keys. No `.env` file on screen. Replay should show no request to `groq.com` or `openrouter.ai`. The frugality line is the required proof. Skip a fiddly network-tab shot.
- Do not open a second product, a homepage generator, or a slide about the market.
- Live is not in this 2:50. A live 429 during the official take is a failed video. Record Replay. The public deploy does have free keys; leave the toggle on replay anyway.

## What the reviewer should be able to retell

1. The founder committed to 82% before the board.
2. A quote that is not in the text was dropped in red, under **Caught**.
3. Compliments and a duplicated `P1` were counted as what they are.
4. Export did not work until a decision, an assumption from this run, a falsification sentence, and a name existed.
5. The run cost $0.00 and made 0 model calls.

If a cleaner take misses item 4, that take is unusable. The checkpoint is the point of the video.
