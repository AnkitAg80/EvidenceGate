# Time-Saved Protocol: Evidence Gate (crossed, blind-scored)

**Question:** How long does a founder take to turn 6 customer-discovery excerpts into an evidence-based decision, with and without Evidence Gate, and is the tool-assisted decision at least as good?

We measure **time** and **quality** together. A faster run that misses the planted traps counts as a failure, not a time saving.

## Materials (all in `benchmark/`)

| File | Purpose | Who sees it |
|---|---|---|
| `pack_a.md` | Pack A: restaurant supplier auto-ordering, 6 excerpts | Testers |
| `pack_b.md` | Pack B: agency client onboarding, 6 excerpts | Testers |
| `SEALED_ANSWER_KEY.md` | 12 planted signals per pack + scoring rubric | **Blind scorer only**, after all runs |
| `benchmark_results.csv` | One row per tester per pack | Coordinator + scorer |
| `build_fixtures.py` | Regenerates packs + key; verifies every planted quote is an exact substring | Anyone (reproducibility) |

**The packs are matched.** Each pack has the same 12 planted signals by role: 2 past behaviour, 1 workaround, 1 commitment, 3 compliments, 2 hypotheticals, 1 opinion, 1 duplicated speaker (P2 appears twice, so 6 excerpts = 5 people), and 1 contradiction between a hypothetical and past behaviour from the same person. The expected decision is the same (`test_next`). `build_fixtures.py` fails if the grade counts differ.

Neither pack is one of the three demo packs bundled in the app, so testers in the tool arm can't use the bundled replay.

## Roles

- **Coordinator** (1 teammate): assigns groups, runs the stopwatch, collects answer files, anonymises them. Never scores.
- **Testers** (minimum 4, ideally 6+): people who did **not** write the packs. HETIC classmates or student founders are ideal. Each tester does **both** arms, one per pack.
- **Blind scorer** (1 teammate who did not coordinate): scores anonymised answer files against the sealed key.

## Crossed design (controls for pack difficulty and learning effects)

| Group | Run 1 | Run 2 |
|---|---|---|
| **G1** | Pack A, **manual** | Pack B, **tool** |
| **G2** | Pack B, **manual** | Pack A, **tool** |
| **G3** (if ≥6 testers) | Pack A, **tool** | Pack B, **manual** |
| **G4** (if ≥8 testers) | Pack B, **tool** | Pack A, **manual** |

Assign testers to groups alternately in sign-up order. With 4 testers, use only G1 and G2 (2 each). With 6 or more, use G1–G3, and G4 if possible, so that the arm order also alternates.

## Procedure (per tester, about 75 minutes total)

1. **Briefing (3 min, read aloud, identical for everyone):** "You are a founder. Read 6 interview excerpts and decide whether the hypothesis survived. Fill in the template: evidence for, evidence against, sample notes, contradictions, decision, and what would change your mind. Quote exact sentences with the excerpt ID. Work as you normally would. There is no time limit, but you're being timed."
2. **Tool arm only: 5-minute untimed familiarisation** on the bundled `dev-pr-reviewer` demo pack (replay mode), so we don't time learning the UI. The tester then switches to **Live mode** and pastes their benchmark pack. The bundled packs use different domains, so this gives no hints about the benchmark packs.
3. **Run 1:** the coordinator starts the stopwatch when the tester opens the pack and stops it when the tester says "done" with the template filled in. The tool arm includes the full checkpoint (pre-commitment, review, ruling) and copying the exported brief into the template.
4. **10-minute break.**
5. **Run 2:** the other pack in the other arm.
6. **Collection:** the coordinator saves each answer as `raw/<tester>_<pack>.txt`, then copies it to `blind/<random6>.txt` with the `Arm` line and any tool branding removed. The tool's exported brief keeps its content but loses its header and footer. The coordinator keeps a private mapping file.

**Manual arm rules:** text editor or spreadsheet, the pack file and Ctrl+F. No AI assistants of any kind.
**Tool arm rules:** Evidence Gate only, in Live mode on the free tier. If a 429 forces the fallback or a skipped devil's advocate, keep going and note it in `notes`.

## Scoring (blind scorer)

Score every `blind/*.txt` with the rubric in `SEALED_ANSWER_KEY.md`:

- `recall_lenient` (0–12), `recall_strict` (0–12)
- `false_validations` (count, lower is better)
- `fabricated_citations` (count, lower is better; check each quoted sentence with Ctrl+F in the pack)
- `decision_score` (0–2), `falsification_score` (0–1)

The coordinator then joins scores back to arms using the private mapping and fills `benchmark_results.csv`.

## Analysis (what goes into the Time-Saved Report)

1. **Primary:** median minutes per arm, and the paired difference per tester (manual minus tool, matched across packs by the crossed design).
2. **Quality guardrail:** median `recall_lenient` per arm. We claim a time saving **only if** the tool arm's median recall is ≥ the manual arm's median recall minus 1 signal, and its `fabricated_citations` total is 0.
3. **Trap-specific results** (these are the critical-thinking claims): the share of testers per arm who caught S11 (duplicate speaker) and S12 (contradiction), and the share who listed any compliment as evidence for the hypothesis.
4. **Decision quality:** the share per arm with `decision_score = 2`.
5. Report **every** run, including failed, slow or negative results, with the raw CSV linked. With n < 10, report medians and individual rows rather than significance tests, and say plainly that the sample is small.

## Threats to validity (stated in the report)

- Small n (4–8 testers), so results are indicative, not statistically conclusive.
- Testers are students, not active founders.
- Synthetic excerpts are shorter and cleaner than real interviews, so real-world savings may be larger (more text) or smaller (messier input).
- The team wrote both the packs and the tool. Mitigations: the answer key is generated and verified by script, scoring is blind, and the packs are matched by construction.
- Free-tier latency varies, so the tool-arm minutes include real API wait time and are not subtracted.

## Pre-registered expectation (written before running; not a result)

Manual: 25–40 min per pack. Tool: 8–15 min per pack, including the checkpoint. We expect tool-arm recall to be equal or higher on S11 and S12 specifically, because the participant counter and contradiction panel surface them deterministically. If the measurements disagree, we report the measurements.
