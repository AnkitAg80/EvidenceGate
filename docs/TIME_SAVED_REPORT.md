# Time-saved report

HETIC asks for the task before and after the agent, with a measured or reasonably estimated time saving. This page gives the estimate. It also says, in the same place, what has **not** been clocked.

**Nothing in the minute columns below is a stopwatch result.** Each range is an engineering estimate for one founder auditing one batch of 6–8 short discovery excerpts. The parts were written so they add up to the totals. They are not observations from `benchmark/benchmark_results.csv`.

## The task

The job is one hypothesis, not a research program. Before anyone schedules a sprint, someone has to:

1. Read the excerpts and tag candidate quotes.
2. Check that every quoted sentence is actually in the text.
3. Notice when the same speaker shows up twice.
4. Separate past behavior, workarounds, and commitments from opinions, compliments, and hypotheticals.
5. Steelman the case against the bet.
6. Write the decision and the observation that would change their mind.

FactSeal still requires the last step. The seal does not open until the founder decides, names an assumption from this run, writes a falsification condition, and signs. Proceeding also requires a rationale, and proceeding on thin evidence requires an override sentence. The estimate includes that checkpoint. It does not include building the feature.

## Before and after

Batch size: 6–8 excerpts, about the length of the shipped synthetic packs (each demo pack is 6). One founder, already familiar with their own notes. Manual arm: a text editor and search. FactSeal arm: Replay or Live, including reading the board and completing the ruling.

| Step | Manual (min) | With FactSeal (min) | What changes |
| :--- | ---: | ---: | :--- |
| Read and tag quotes | 10–14 | 3–4 | Call 1 proposes quotes and grades. The founder still reads the ledger. |
| Check quotes are verbatim | 8–12 | 1–2 | The verifier drops any string that is not in the excerpt. The founder opens **Caught**. |
| Deduplicate speakers | 4–6 | 1 | The **Voices** panel marks a repeated `participantId` (on Clinic Auto-Reports, `P1 ×2` and `P3 ×2`). |
| Separate hard behavior from compliments | 6–8 | 2–3 | Six grades plus the calibration arc. The founder can override a grade in writing. |
| Steelman the counter-case | 4–6 | 1–2 | **The case against you** and Exhibits A–C are on screen. The founder still has to read them. |
| Write the falsification brief | 3–4 | 2–3 | Same human writing. The checklist will not export until it is done. |
| **Total** | **35–50** | **10–15** | The human checkpoint is inside the FactSeal column. |

### What we are willing to say about the difference

- A central case inside those bands is about 42 minutes by hand and about 12 minutes with FactSeal: about 30 minutes saved, about 70% less time on this batch.
- The published reasonable band is **about 25–35 minutes saved per interview batch, about a 60–70% reduction**.
- Subtracting the extreme ends (35 minus 15, and 50 minus 10) spans 20–40 minutes. We do not publish that wider span as the estimate. The 25–35 minute band is the overlap we consider reasonable for a careful pass, not a measured confidence interval.
- The quality claim we attach to the estimate, still as an expectation: FactSeal makes the duplicate-speaker trap and the compliment trap visible on the board, so a rushed manual pass is more likely to miss them. That expectation is not a scored result. The protocol below is how we would score it.

If a later human benchmark is slower, or if it catches less, that result replaces this estimate on the Devpost page. This table does not get edited into looking like a measurement.

## What is not this table

The crossed, blind-scored protocol is [`benchmark/TIME_SAVED_PROTOCOL.md`](../benchmark/TIME_SAVED_PROTOCOL.md). It is a different document, with a different pre-registered expectation, and it has not been run.

| | This report | The benchmark protocol |
| :--- | :--- | :--- |
| Status | Engineering estimate, labeled as such | Designed, not executed |
| Packs | The founder’s own 6–8 excerpts, illustrated with the demo packs | `benchmark/pack_a.md` and `benchmark/pack_b.md` (restaurant supplier, agency onboarding). Not the three in-app demo packs. |
| Design | One person, before vs after, judgment | Crossed arms, minimum 4 testers who did not write the packs, blind scorer, sealed answer key |
| Pre-registered minutes in the protocol | — | Manual 25–40 min, tool 8–15 min, written before any run. Also not a result. |
| Results file | None | [`benchmark/benchmark_results.csv`](../benchmark/benchmark_results.csv) |

The CSV ships with a header row and **no data rows**. We did not invent runs, recall scores, or token counts to fill it. When human testers finish, each run is one row. With fewer than 10 testers the protocol says to report medians and the individual rows, and to claim a time saving only if tool-arm recall stays within one planted signal of the manual arm and fabricated citations stay at zero.

Future rows plug in there. They do not get back-filled from the estimate above.

## Not the same as the live model clock

On 18 December 2026 one public Live run of Clinic Auto-Reports returned in 4,104 ms and used 4,382 tokens (`docs/AI_DISCLOSURE.md`). That is provider time and tokens. It is not the 10–15 minute founder pass above, which includes reading the board and writing the ruling. Do not subtract 4.1 seconds from the estimate and call the remainder a measurement.

## How a judge should read the Devpost line

The paste-ready sentence is: a careful manual audit of 6–8 discovery excerpts is about 35–50 minutes; FactSeal, including the mandatory human checkpoint, is about 10–15 minutes; the reasonable saving is about 25–35 minutes per batch, about 60–70%, with the duplicate-speaker and compliment traps surfaced on the board. That sentence is an estimate. The blind protocol is specified and unfilled.
