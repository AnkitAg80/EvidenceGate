# Human judgment

FactSeal is built for the 20% “Human Judgment by Design” score and for the **Critical Thinking by Design Award (€150)**. The agent prepares a hostile reading of interviews the founder already has. The founder decides whether a sprint happens. Those are different jobs, and the export seal is how the difference is enforced.

The award text in the HETIC guide is about strengthening critical thinking rather than replacing it. A summary with action items fails that test. A board that can be copied before the founder has said what they believe also fails it. The gate below is the product.

## What the agent does

The agent is the pipeline in [`ARCHITECTURE.md`](ARCHITECTURE.md). The request and response shapes are [`../src/lib/types.ts`](../src/lib/types.ts). It never selects `test_next`, `proceed_with_rationale`, or `park`.

| Step | Agent work | Why it is not a decision |
| :--- | :--- | :--- |
| PII redaction | Deterministic removal of URLs, emails, IBANs, Luhn-valid card numbers, and phone-like numbers. | Hygiene. It does not judge the customer. |
| Call 1, `openai/gpt-oss-20b` | Proposes quotes, one of six grades, a stance (`supports`, `contradicts`, `neutral`), a one-line reason, and contradiction candidates. | A proposal. The verifier can throw it away. |
| Substring verifier | Keeps a quote only when the string is actually in the redacted excerpt. Writes the line number and character offsets. Moves everything else to `droppedQuotes`. | A citation check, not agreement with the grade. |
| Unique-participant counter | Counts `participantId`. Lists duplicate speakers with excerpt count and quote count. Computes hard-evidence ratio and how many **distinct** people support the bet with hard grades. | Stops “8 quotes” from meaning “8 customers.” |
| Demo hallucination | If **Plant a fake quote** is on, inserts one fake quote before the verifier. | A test of the check. The drop reason says so. |
| Call 2, `openai/gpt-oss-120b` | Competing explanation, strongest counter-case, assumptions that are fragile, one cheap disconfirming experiment. Sees spans, not the whole transcript. | An argument. It does not outrank the founder. |
| Calibration | Compares the **locked** prediction and confidence with the verified mix. Writes `calibrationHeadline` and warnings. Sets `requiresOverrideJustification` when `hardEvidenceRatio < 0.4` or `hardSupportingUniqueParticipants < 2`. | A mirror. It does not change the prediction the founder already locked. |

If Call 2 is skipped because of a rate limit, `deterministicCritic()` still supplies one assumption (`review-sample-support`) and the founder still rules. A missing model critic is not a yes. The stand-in is labeled with `status: "skipped_rate_limit"`.

## What the founder does

All of this is typed structure, not a vibe. See `FounderPreCommitment` and `FounderRuling` in [`../src/lib/types.ts`](../src/lib/types.ts). `canUnlockExport()` in [`../src/lib/export.ts`](../src/lib/export.ts) is the lock. `renderDecisionBriefMarkdown()` prints the ruling; it does not author it.

### 1. Pre-commitment, before any result

On stage **01 Predict** the founder sets:

- `prediction`: `survived`, `inconclusive`, or `invalidated` (labels **Survived**, **Inconclusive**, **Invalidated**)
- `confidence`: an integer from 0 to 100
- `lockedAt`: written when they press **Lock belief & run audit**

The evidence board is not on screen yet. They cannot slide the number after they have seen the compliment count and pretend that was their prior. That is the critical-thinking act: say what you expect, then look.

### 2. Reading, including the right to disagree with a grade

On stage **02 Evidence**, every verified quote already shows `Why <grade>:` and the model’s one-line reason. Opening **Override** is optional. The UI then exposes:

- six grade radios,
- a **Why you disagree (required)** field,
- **Save override**, which stays disabled until the reason is non-empty and the grade actually changes,
- **Restore model grade** once an override exists.

The ruling stores `quoteOverrides[]` as `{ quoteId, originalGrade, newGrade, reason }`. The brief prints the model grade and, when present, `Founder override: {newGrade} · {reason}`.

`VerifiedQuote.founderDismissed` exists on the TypeScript schema, and `renderDecisionBriefMarkdown()` will print “Dismissed by the founder.” if that flag is true. **The current UI does not set it.** There is no dismiss control in `EvidenceStage.tsx`. A founder who rejects a quote does it by overriding the grade in writing, or by saying so in the ruling. Do not describe a dismiss button that is not on the screen.

Dropped quotes are not editable back into evidence. If the verifier could not find the string, it is not a quote. The founder can still read the excerpt and decide the hypothesis is fine for other reasons. They do that in the ruling, in writing.

### 3. The sprint ruling

The buttons on **04 Ruling** are **Test next**, **Proceed**, and **Park**. Stored values:

| Choice | Button | Meaning |
| :--- | :--- | :--- |
| `test_next` | Test next | Do not build yet. Run the disconfirming experiment, or a tighter one the founder writes. |
| `proceed_with_rationale` | Proceed | Build anyway. The rationale is required. If the sample is thin, `overrideJustification` is also required. |
| `park` | Park | Do not spend the sprint. The hypothesis stays unproven. |

`canUnlockExport` is the whole gate. These are the checks, in order, and the exact `missingReasons` strings:

1. `Select a decision.` — `ruling.decision` must be one of the three keys above.
2. `Review at least one challenged assumption from this run.` — at least one id in `challengedAssumptionIds` must be on `analysis.devilsAdvocate.challengedAssumptions` for this response. An id from a previous run does not count.
3. `State what evidence would change your mind.` — `falsificationCondition` must be non-blank. Required for Test next, Proceed, and Park.
4. `Add the founder's name.` — `founderName` must be non-blank. The field label is **Signed by the founder**.
5. Only when `decision === "proceed_with_rationale"`: `Explain why you are proceeding.` — `rationale` must be non-blank.
6. Only when that decision is chosen **and** `analysis.calibration.requiresOverrideJustification` is true: `Justify proceeding despite weak evidence.` — `overrideJustification` must be non-blank.

`requiresOverrideJustification` is computed in `computeCalibration()` as `hardEvidenceRatio < 0.4 || hardSupportingUniqueParticipants < 2`. It is not set merely because `evidenceSignal` is `weak` or `contradicted`. Test next and Park never ask for the rationale or the override sentence.

The wax seal’s checklist is built from those same strings, so the UI cannot drift from the function. Export stays off until `unlocked` is true. There is no batch approve.

Clinic Auto-Reports in the bundled replay stores `hardEvidenceRatio` 0.12 (2 of 16) and `hardSupportingUniqueParticipants` 0. A Replay response recomputes 2/16 = 0.125. Both are under 0.4, so Proceed on that pack does require the override sentence. Test next does not. The calibration arc rounds 12.5% to 13%.

### 4. The decision they still own

The markdown file is a record. It is not a ticket, a customer email, or a roadmap change. The founder closes the laptop and either runs the experiment or does not. The software cannot do that step, and it does not offer a button that pretends to.

Unlocked, the brief panel shows **Copy Markdown**, **.md**, and **.json**. The JSON body is `{ analysis, ruling }`.

## Why the boundary is drawn here

Customer-discovery notes are where founders fool themselves. Compliments (“love it,” “super cool”) and hypotheticals (“I would totally pay”) feel like demand. Past behavior, a workaround they already do, or a commitment of time or money is different. The six grades force that split into the open. The participant counter forces the second common lie: one operations manager who talked twice is not two design partners.

The pre-commitment is there so the board cannot flatter you into a new story. The calibration headline the code actually writes is: “You locked {confidence}% confidence. {hardEvidenceCount} of {totalVerifiedQuotes} verified quotes are hard evidence, with hard support from {hardSupportingUniqueParticipants} distinct participant(s).” You may still proceed. The brief then prints the override justification next to the model’s read.

Call 2 exists so the model is not only a stenographer. A single extractor agrees with the hypothesis it was handed. The 120B critic is a different model, on a different rate-limit bucket, and it is instructed to argue against the bet. The founder has to mark at least one assumption from **this** run. The unlock checks the id.

This is the opposite of a writing assistant. Nothing outbound is generated. The optional experiment text from Call 2 is a suggestion inside the critic’s card. The falsification condition that ships in the brief is the sentence the founder typed.

## What we will not automate

- Whether the company should exist.
- Whether a polite customer was lying. We cannot hear that. See Responsible AI.
- Whether a paraphrase that failed the substring check was “basically the same.” The founder reads the line.
- Sending a follow-up, updating a CRM, or rewriting the homepage. Those are later decisions with their own checkpoints. They are out of scope so this checkpoint stays one screen.

## How a judge can see it in under a minute

1. Stage **01 Predict** is open. The board is not.
2. After **Lock belief & run audit**, a quote that is not in the transcript is on the vermilion **Verifier caught** banner and under the **Caught** tab.
3. **Voices** shows repeated speakers as one person (`P1 ×2` on the default pack, and `P3 ×2`).
4. Stage **04 Ruling** shows the wax seal and **To break the seal**. Copy Markdown is absent.
5. A decision, one assumption from this run, a falsification sentence, and a name break the seal. Proceed adds the rationale, and thin evidence adds the override sentence.
6. The brief contains the locked confidence, the model grades, any written override, and the founder’s name.

That sequence is the demo script. If a build review ever lets export fire before step 5, the judgment section of the submission is false and must be rewritten before Devpost.
