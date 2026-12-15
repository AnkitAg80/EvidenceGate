# Human judgment

Evidence Gate is built for the 20% “Human Judgment by Design” score and for the **Critical Thinking by Design Award (€150)**. The agent prepares a hostile reading of interviews the founder already has. The founder decides whether a sprint happens. Those are different jobs, and the export button is how the difference is enforced.

The award text in the HETIC guide is about strengthening critical thinking rather than replacing it. A summary with action items fails that test. A board that can be copied before the founder has said what they believe also fails it. The gate below is the product.

## What the agent does

The agent is the pipeline in [`CONTRACT.md`](../CONTRACT.md). It never selects `test_next`, `proceed_with_rationale`, or `park`.

| Step | Agent work | Why it is not a decision |
| :--- | :--- | :--- |
| PII redaction | Deterministic removal of emails and phone-like numbers. | Hygiene. It does not judge the customer. |
| Call 1, `openai/gpt-oss-20b` | Proposes quotes, one of six grades, a stance (`supports`, `contradicts`, `neutral`), a one-line reason, and contradiction candidates. | A proposal. The verifier can throw it away. |
| Substring verifier | Keeps a quote only when the string is actually in the redacted excerpt. Writes the line number and character offsets. Moves everything else to `droppedQuotes`. | A citation check, not agreement with the grade. |
| Unique-participant counter | Counts `participantId`. Lists duplicate speakers with excerpt count and quote count. Computes hard-evidence ratio and how many **distinct** people support the bet with hard grades. | Stops “8 quotes” from meaning “8 customers.” |
| Demo hallucination | If asked, inserts one fake quote before the verifier. | A test of the check. The drop reason says so. |
| Call 2, `openai/gpt-oss-120b` | Competing explanation, strongest counter-case, assumptions that are fragile, one cheap disconfirming experiment. Sees spans, not the whole transcript. | An argument. It does not outrank the founder. |
| Calibration | Compares the **locked** prediction and confidence with the verified mix. Writes `calibrationHeadline` and warnings. Sets `requiresOverrideJustification` when someone wants to proceed on a thin sample (`hardEvidenceRatio < 0.4` or fewer than 2 unique people with hard supporting evidence). | A mirror. It does not change the prediction the founder already locked. |

If Call 2 is skipped because of a rate limit, the founder still rules. A missing critic is not a yes.

## What the founder does

All of this is typed structure, not a vibe. See `FounderPreCommitment` and `FounderRuling` in `src/lib/types.ts`. `canUnlockExport()` in `src/lib/export.ts` is the lock. `renderDecisionBriefMarkdown()` prints the ruling; it does not author it.

### 1. Pre-commitment, before any result

The founder writes:

- `prediction`: `survived`, `inconclusive`, or `invalidated`
- `confidence`: an integer from 0 to 100
- `lockedAt`: the time they committed

The evidence board is not on screen yet. They cannot slide the number after they have seen the compliment count and pretend that was their prior. That is the critical-thinking act: say what you expect, then look.

### 2. Reading, including the right to disagree with a grade

For any verified quote the founder may:

- leave the model grade,
- set `founderOverrideGrade` to another of the six grades, with `founderOverrideReason`,
- or `founderDismissed` the quote.

Overrides are stored next to the original grade. The brief shows both. Dismissing a quote does not delete it from the trace.

Dropped quotes are not editable back into evidence. If the verifier could not find the string, it is not a quote. The founder can still read the excerpt and decide the hypothesis is fine for other reasons. They do that in the ruling, in writing.

### 3. The sprint ruling

`FounderDecision` is exactly one of:

| Choice | Meaning |
| :--- | :--- |
| `test_next` | Do not build yet. Run the disconfirming experiment, or a tighter one the founder writes. |
| `proceed_with_rationale` | Build anyway. The rationale is required. If the sample is thin, `overrideJustification` is also required. |
| `park` | Do not spend the sprint. The hypothesis stays unproven. |

Plus, always:

- `challengedAssumptionIds`: at least one assumption from the critic, or the founder’s own, that they actually looked at.
- `falsificationCondition`: the observation that would change their mind. Required for every decision, including Park and Proceed. “We’ll see” does not unlock.
- `rationale`: required for Proceed, and required when they override a weak-evidence warning.
- `founderName` and `ruledAt`: the signature line. The person taking the blame is on the brief.

Export stays off until `canUnlockExport` returns `unlocked: true`. `missingReasons` tells them which field is empty. There is no batch approve and no “looks good.”

### 4. The decision they still own

The markdown file is a record. It is not a ticket, a customer email, or a roadmap change. The founder closes the laptop and either runs the experiment or does not. The software cannot do that step, and it does not offer a button that pretends to.

## Why the boundary is drawn here

Customer-discovery notes are where founders fool themselves. Compliments (“love it,” “super cool”) and hypotheticals (“I would totally pay”) feel like demand. Past behavior, a workaround they already do, or a commitment of time or money is different. The six grades force that split into the open. The participant counter forces the second common lie: one operations manager who talked twice is not two design partners.

The pre-commitment is there so the board cannot flatter you into a new story. If you locked “survived” at 82% and six of the supporting lines are compliments from two speakers, the headline says that. You may still proceed. You may not proceed in silence.

Call 2 exists so the model is not only a stenographer. A single extractor agrees with the hypothesis it was handed. The 120B critic is a different model, on a different rate-limit bucket, and it is instructed to argue against the bet. The founder has to mark at least one assumption as challenged. Skipping the critic because it is uncomfortable is not available: the unlock requires the id.

This is the opposite of a writing assistant. Nothing outbound is generated. The optional experiment text from Call 2 is a suggestion inside the critic’s card. The falsification condition that ships in the brief is the sentence the founder typed.

## What we will not automate

- Whether the company should exist.
- Whether a polite customer was lying. We cannot hear that. See Responsible AI.
- Whether a paraphrase that failed the substring check was “basically the same.” The founder reads the line.
- Sending a follow-up, updating a CRM, or rewriting the homepage. Those are later decisions with their own checkpoints. They are out of scope so this checkpoint stays one screen.

## How a judge can see it in under a minute

1. The prediction control is enabled and the board is not.
2. After the run, a quote that is not in the transcript is red and listed under dropped.
3. The composition line shows compliments and `P1` as one person with two excerpts.
4. Export is disabled.
5. A falsification sentence and a decision enable it.
6. The brief contains the locked confidence, the model grades, any override, and the founder’s name.

That sequence is the demo script. If a build review ever lets export fire before step 5, the judgment section of the submission is false and must be rewritten before Devpost.
