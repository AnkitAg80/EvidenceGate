#!/usr/bin/env python3
"""
Evidence Gate: single source of truth for synthetic fixtures, replay JSON and benchmark packs.

Owner: hetic-kiro. Run from the evidence-gate/ folder:

    python benchmark/build_fixtures.py

Generates (and overwrites):
  - src/data/fixtures.ts            FIXTURE_PACKS + DEFAULT_FIXTURE_ID
  - public/fixture-replay.json      { [fixtureId]: AnalyzeResponse }
  - benchmark/pack_a.md, pack_b.md  matched manual/tool benchmark packs
  - benchmark/SEALED_ANSWER_KEY.md  planted signals + scoring rubric

Every quote offset, line number and composition count is COMPUTED here, never hand-typed,
and the script exits non-zero if any quote is not an exact substring of its excerpt.

All people, clinics, agencies and companies are 100% synthetic. No real PII.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HARD = {"past_behaviour", "workaround", "commitment"}
SOFT = {"opinion", "compliment", "hypothetical"}
GRADES = HARD | SOFT
STANCES = {"supports", "contradicts", "neutral"}
CREATED_AT = "2026-12-15T09:00:00.000Z"


def lines(*rows: str) -> str:
    return "\n".join(rows)


# =============================================================================
# DEMO FIXTURE PACKS (src/data/fixtures.ts + public/fixture-replay.json)
# =============================================================================
PACKS = [
    # ------------------------------------------------------------------ PACK 1
    {
        "id": "clinic-auto-reports",
        "title": "Clinic Auto-Reports",
        "subtitle": "B2B health-clinic SaaS · weekly KPI email reports",
        "badge": "Default demo · Compliment trap",
        "hypothesis": "Independent dental and physio clinics will pay $199/month for automated weekly KPI email reports.",
        "targetSegment": "Independent dental and physiotherapy clinics with 5-15 staff",
        "whatWouldProveMeWrong": "Clinic decision-makers show no past behaviour of reading or paying for performance reports, or their real recurring pain is somewhere else.",
        "plantedSignalsSummary": (
            "6 excerpts but only 4 unique participants: P1 (the enthusiastic practice manager) appears in INT-01 and INT-04, "
            "and P3 appears in INT-03 and INT-06. Every supporting quote is soft noise: compliments, hypotheticals "
            "('I would totally read it') and a price opinion from someone with no budget authority. 6 of the 9 supporting "
            "quotes come from P1 alone. The only hard evidence is from P3: one real workaround (4 hours every Monday matching "
            "insurance remittances against bank deposits in a spreadsheet) and one concrete contradiction (their clinic already "
            "had automated KPI emails and archived them after three weeks). The buried real pain is 1-click insurance billing "
            "reconciliation, not KPI emails. Expected founder ruling: Park or Test Next (pivot test), never Proceed."
        ),
        "excerpts": [
            {
                "id": "INT-01", "participantId": "P1",
                "participantLabel": "P1 · Practice Manager, dental clinic (Synthetic)",
                "role": "Practice Manager", "companySize": "9 staff",
                "text": lines(
                    "Interviewer: Thanks for making time. How do you look at clinic performance today?",
                    "P1: I mean, we're busy, so it's mostly gut feel to be honest.",
                    "Interviewer: We're exploring a weekly email that summarises your clinic's key numbers.",
                    "P1: Oh, I love this idea, honestly. A weekly email with all our numbers would be amazing.",
                    "Interviewer: When did you last pull a number like chair utilisation or no-show rate?",
                    "P1: Maybe at the end of the quarter, the owner asked for it once.",
                    "P1: But if it landed in my inbox every Monday, I would totally read it.",
                    "P1: And $199 a month sounds super reasonable for something this useful.",
                ),
            },
            {
                "id": "INT-02", "participantId": "P2",
                "participantLabel": "P2 · Owner, physiotherapy clinic (Synthetic)",
                "role": "Clinic Owner", "companySize": "5 staff",
                "text": lines(
                    "Interviewer: How do you keep track of how the clinic is doing?",
                    "P2: I check the booking calendar most mornings, that's about it.",
                    "Interviewer: Have you ever paid for a reporting or dashboard tool?",
                    "P2: No. I've never really felt the need.",
                    "P2: It's a nice idea, I think a lot of clinics would like it.",
                    "P2: For me personally, reports are a nice-to-have, not a must-have.",
                    "Interviewer: What would make you switch or add a tool?",
                    "P2: Anything that gets us paid faster by the insurers. That's where the stress is.",
                ),
            },
            {
                "id": "INT-03", "participantId": "P3",
                "participantLabel": "P3 · Office Manager, dental group (Synthetic)",
                "role": "Office Manager", "companySize": "14 staff",
                "text": lines(
                    "Interviewer: Tell me about the last time admin work ate your week.",
                    "P3: Every Monday I export the insurance remittance file and match it line by line against the bank deposits in a spreadsheet.",
                    "P3: It takes me about four hours, every single week.",
                    "Interviewer: What happens when a line doesn't match?",
                    "P3: I flag it in yellow and call the insurer on Thursday, when the queue is shorter.",
                    "Interviewer: How do you feel about weekly KPI reports?",
                    "P3: Sure, numbers are nice. But nobody here is asking me for charts.",
                ),
            },
            {
                "id": "INT-04", "participantId": "P1",
                "participantLabel": "P1 · Practice Manager, dental clinic (Synthetic)",
                "role": "Practice Manager", "companySize": "9 staff",
                "text": lines(
                    "Interviewer: Thanks for the follow-up call. Did you share the mock report with the owner?",
                    "P1: Not yet, but I'm sure he'll love it. It looks really professional.",
                    "P1: Honestly, every clinic should have this.",
                    "Interviewer: If we started a paid pilot next week, who would approve the spend?",
                    "P1: That would be the owner. I'd have to ask him, he decides on software.",
                    "P1: I would definitely push for it though, I think we'd use it all the time.",
                ),
            },
            {
                "id": "INT-05", "participantId": "P4",
                "participantLabel": "P4 · Clinic Lead, sports physio (Synthetic)",
                "role": "Clinic Lead", "companySize": "7 staff",
                "text": lines(
                    "Interviewer: What's the most annoying recurring task in your clinic?",
                    "P4: Chasing insurer payments, by far. Reports are fine.",
                    "Interviewer: Here's the demo email we mocked up.",
                    "P4: The demo email you showed looks great, really clean design.",
                    "P4: I could see us paying for it at some point, maybe next year.",
                    "Interviewer: Have you looked for anything that helps with insurer payments?",
                    "P4: Not really, I assumed it's just part of the job.",
                ),
            },
            {
                "id": "INT-06", "participantId": "P3",
                "participantLabel": "P3 · Office Manager, dental group (Synthetic)",
                "role": "Office Manager", "companySize": "14 staff",
                "text": lines(
                    "Interviewer: Quick follow-up. Has your clinic ever used an automated KPI email?",
                    "P3: We had one from our previous practice software vendor for about a year.",
                    "P3: After the first three weeks nobody opened them. I set up a filter to archive them.",
                    "Interviewer: What would you have wanted instead?",
                    "P3: If you could make the insurance payments reconcile themselves with one click, I'd pay for that tomorrow.",
                ),
            },
        ],
        "quotes": [
            ("INT-01", "Oh, I love this idea, honestly. A weekly email with all our numbers would be amazing.", "compliment", "supports",
             "Polite enthusiasm about the concept; describes no past action or spend."),
            ("INT-01", "But if it landed in my inbox every Monday, I would totally read it.", "hypothetical", "supports",
             "Speculative future behaviour ('would totally'); P1 admits pulling numbers only once a quarter."),
            ("INT-01", "And $199 a month sounds super reasonable for something this useful.", "opinion", "supports",
             "Price opinion from someone who later says they cannot approve software spend."),
            ("INT-02", "It's a nice idea, I think a lot of clinics would like it.", "compliment", "supports",
             "Praise projected onto other clinics; P2 distances themselves from it."),
            ("INT-02", "For me personally, reports are a nice-to-have, not a must-have.", "opinion", "contradicts",
             "The clinic owner (a buyer) explicitly ranks reports as non-essential."),
            ("INT-02", "Anything that gets us paid faster by the insurers. That's where the stress is.", "opinion", "contradicts",
             "Points the pain at insurer payments, not KPI reporting."),
            ("INT-03", "Every Monday I export the insurance remittance file and match it line by line against the bank deposits in a spreadsheet.", "workaround", "contradicts",
             "Hard evidence of a painful recurring manual process, but for billing reconciliation, not KPI reporting."),
            ("INT-04", "Not yet, but I'm sure he'll love it. It looks really professional.", "compliment", "supports",
             "P1 did not share the mock with the decision-maker; predicts someone else's reaction."),
            ("INT-04", "Honestly, every clinic should have this.", "compliment", "supports",
             "Generic praise with no personal commitment."),
            ("INT-04", "That would be the owner. I'd have to ask him, he decides on software.", "opinion", "neutral",
             "Reveals P1 has no budget authority; useful context, not evidence for or against demand."),
            ("INT-04", "I would definitely push for it though, I think we'd use it all the time.", "hypothetical", "supports",
             "Future intention ('would definitely'); no pilot, date or money offered."),
            ("INT-05", "Chasing insurer payments, by far. Reports are fine.", "opinion", "contradicts",
             "Second independent participant naming insurer payments as the top recurring pain."),
            ("INT-05", "The demo email you showed looks great, really clean design.", "compliment", "supports",
             "Praise for visual design, not for value delivered."),
            ("INT-05", "I could see us paying for it at some point, maybe next year.", "hypothetical", "supports",
             "Vague, distant purchase intention with no trigger or budget."),
            ("INT-06", "After the first three weeks nobody opened them. I set up a filter to archive them.", "past_behaviour", "contradicts",
             "Concrete past behaviour: this clinic already received automated KPI emails and actively archived them."),
            ("INT-06", "If you could make the insurance payments reconcile themselves with one click, I'd pay for that tomorrow.", "hypothetical", "contradicts",
             "Hypothetical, but it points away from KPI emails toward billing reconciliation; matches P3's real workaround."),
        ],
        "dropped": [
            ("INT-02", "P2", "We'd sign up today at $199 a month if it saved me an hour.", "commitment",
             "Exact or normalized substring not found in INT-02. P2 never mentions price, signing up or time saved. "
             "This fabricated 'commitment' was removed before grading and is excluded from every count."),
        ],
        "contradictions": [
            ("Do clinic staff actually read weekly KPI emails?", 2, 15,
             "P1 says they 'would totally read' a Monday KPI email (hypothetical), while P3's clinic already had automated KPI "
             "emails and archived them after three weeks (past behaviour). Past behaviour outranks stated intention."),
            ("Where is the real recurring pain?", 3, 7,
             "P1 calls $199/month 'super reasonable' for reports, but the only hard workaround in the sample is 4 hours a week "
             "of insurance-remittance reconciliation (P3), echoed as the top pain by P2 and P4."),
        ],
        "preCommitment": {"prediction": "survived", "confidence": 80},
        "devilsAdvocate": {
            "competingExplanation": (
                "Interviewees were being polite to a founder showing them a nicely designed mock. The 'demand' is social "
                "desirability, concentrated in one enthusiastic practice manager (P1) who cannot approve spend. The clinics' "
                "actual willingness to pay sits in insurance billing reconciliation, a different product."
            ),
            "strongestCounterCase": (
                "Not one supporting quote is hard evidence. The only past behaviour about KPI emails (P3, INT-06) shows a clinic "
                "that had them and archived them within three weeks. The only real workaround (P3, INT-03) is a 4-hour weekly "
                "remittance reconciliation, and two more participants (P2, P4) independently name insurer payments as their top "
                "stress. If you build KPI emails, you are building the thing clinics already ignore."
            ),
            "challengedAssumptions": [
                {"id": "A-1", "assumption": "Clinic staff will read a weekly KPI email.",
                 "whyFragile": "The only behavioural data point says the opposite: KPI emails were archived after three weeks.",
                 "citedQuoteIds": ["CL-Q02", "CL-Q15"]},
                {"id": "A-2", "assumption": "The people praising the product can buy it.",
                 "whyFragile": "P1 produced 6 of the 9 supporting quotes but says the owner decides on software and hasn't shown him the mock.",
                 "citedQuoteIds": ["CL-Q08", "CL-Q10", "CL-Q11"]},
                {"id": "A-3", "assumption": "Reporting is the clinics' most valuable problem to solve.",
                 "whyFragile": "Three of four participants point to insurer payments; one spends 4 hours a week on it in a spreadsheet.",
                 "citedQuoteIds": ["CL-Q06", "CL-Q07", "CL-Q12"]},
            ],
            "disconfirmingExperiment": {
                "title": "Two-offer smoke test to clinic owners",
                "action": (
                    "Email 20 clinic owners (not managers) two one-line offers with a 'Book a 15-min setup call' link each: "
                    "(A) weekly KPI email for $199/month, (B) 1-click insurance remittance reconciliation for $199/month. "
                    "Track booked calls per offer for 5 business days."
                ),
                "passThreshold": "Offer A gets at least 3 booked calls from owners AND at least as many as offer B. Otherwise park KPI emails and test B.",
                "estimatedEffort": "3 hours, $0",
            },
            "status": "completed",
            "note": "Recorded replay: curated reference output for the bundled synthetic pack. No LLM call was made.",
        },
    },
    # ------------------------------------------------------------------ PACK 2
    {
        "id": "freelance-tax-copilot",
        "title": "Freelance Tax Copilot",
        "subtitle": "Fintech for creators · auto-set-aside quarterly taxes",
        "badge": "Mixed evidence · Segment split",
        "hypothesis": "US freelance designers and developers will pay $24/month for a copilot that automatically sets aside quarterly estimated taxes from every incoming client payment.",
        "targetSegment": "US solo freelancers (designers and developers) with irregular 1099 income",
        "whatWouldProveMeWrong": "Freelancers already handle estimated taxes cheaply through an accountant or habit, have never been penalised, or abandon money tools within weeks.",
        "plantedSignalsSummary": (
            "6 excerpts from 6 unique participants in two hidden segments. Full-time freelancers (P1, P2, P3) give hard supporting "
            "evidence: an IRS underpayment penalty actually paid, a manual 30% transfer workaround after every invoice, and a real "
            "commitment (paid the $24 early-access checkout during the call). Side-hustle creators (P4, P5, P6) contradict it: one "
            "pays an accountant once a year and has never been penalised, one cancelled two budgeting apps within a month, and one "
            "offers only compliments and hypotheticals. Expected founder ruling: Test Next, narrowed to full-time freelancers, not "
            "a blanket Proceed for 'creators'."
        ),
        "excerpts": [
            {
                "id": "INT-01", "participantId": "P1",
                "participantLabel": "P1 · Full-time freelance product designer (Synthetic)",
                "role": "Freelance Product Designer", "companySize": "Solo",
                "text": lines(
                    "Interviewer: Tell me about the last tax season.",
                    "P1: Last April I paid a $410 underpayment penalty because I skipped two quarterly payments.",
                    "P1: I just didn't have the cash sitting there when the deadline hit.",
                    "Interviewer: What did you change afterwards?",
                    "P1: Honestly, nothing yet. I keep meaning to.",
                    "P1: This is a really smart idea, by the way.",
                ),
            },
            {
                "id": "INT-02", "participantId": "P2",
                "participantLabel": "P2 · Full-time freelance web developer (Synthetic)",
                "role": "Freelance Web Developer", "companySize": "Solo",
                "text": lines(
                    "Interviewer: How do you handle estimated taxes today?",
                    "P2: Every time a client pays, I open my spreadsheet and manually move 30% into a separate savings account.",
                    "P2: When a big invoice lands on a Friday night I forget, and then I'm short in September.",
                    "Interviewer: How long does that routine take?",
                    "P2: Ten minutes each time, but it's the remembering that hurts, not the minutes.",
                ),
            },
            {
                "id": "INT-03", "participantId": "P3",
                "participantLabel": "P3 · Full-time freelance motion designer (Synthetic)",
                "role": "Freelance Motion Designer", "companySize": "Solo",
                "text": lines(
                    "Interviewer: If this existed today, what would you do?",
                    "P3: I'd want it before the January payment, that one always scares me.",
                    "Interviewer: The early-access checkout is live if you want it.",
                    "P3: Done, I just paid the $24 early-access checkout on your waitlist page while we were talking.",
                    "P3: Send me the onboarding link tonight.",
                ),
            },
            {
                "id": "INT-04", "participantId": "P4",
                "participantLabel": "P4 · Part-time illustrator with a day job (Synthetic)",
                "role": "Part-time Illustrator", "companySize": "Solo (side income)",
                "text": lines(
                    "Interviewer: How do taxes on your illustration income work for you?",
                    "P4: My accountant does everything once a year for $350 and I've never been penalised.",
                    "P4: My day job withholds enough that the side income barely moves the needle.",
                    "Interviewer: Would automation change anything for you?",
                    "P4: Not really. It sounds handy for other people.",
                ),
            },
            {
                "id": "INT-05", "participantId": "P5",
                "participantLabel": "P5 · Part-time video creator (Synthetic)",
                "role": "Part-time Video Creator", "companySize": "Solo (side income)",
                "text": lines(
                    "Interviewer: What do you think of the concept?",
                    "P5: Love it, the design is gorgeous.",
                    "P5: If my channel takes off next year, I would totally sign up.",
                    "Interviewer: How much did your channel earn last year?",
                    "P5: Around $3,000, so it's not really a tax problem yet.",
                ),
            },
            {
                "id": "INT-06", "participantId": "P6",
                "participantLabel": "P6 · Part-time newsletter writer (Synthetic)",
                "role": "Part-time Newsletter Writer", "companySize": "Solo (side income)",
                "text": lines(
                    "Interviewer: Have you used money or budgeting apps before?",
                    "P6: I tried two budgeting apps last year and cancelled both within a month.",
                    "P6: Connecting my bank felt creepy and the categories were always wrong.",
                    "Interviewer: What would make you trust one?",
                    "P6: I guess if it never touched my bank login, I might try it.",
                ),
            },
        ],
        "quotes": [
            ("INT-01", "Last April I paid a $410 underpayment penalty because I skipped two quarterly payments.", "past_behaviour", "supports",
             "Real money already lost to the exact problem the product targets."),
            ("INT-01", "Honestly, nothing yet. I keep meaning to.", "past_behaviour", "neutral",
             "Pain did not trigger action; the problem may not be urgent enough to change behaviour on its own."),
            ("INT-01", "This is a really smart idea, by the way.", "compliment", "supports",
             "Polite praise; carries no weight on its own."),
            ("INT-02", "Every time a client pays, I open my spreadsheet and manually move 30% into a separate savings account.", "workaround", "supports",
             "A recurring manual workaround the product would replace directly."),
            ("INT-02", "When a big invoice lands on a Friday night I forget, and then I'm short in September.", "past_behaviour", "supports",
             "Concrete failure mode of the current workaround."),
            ("INT-03", "Done, I just paid the $24 early-access checkout on your waitlist page while we were talking.", "commitment", "supports",
             "Real money committed during the interview at the target price."),
            ("INT-03", "I'd want it before the January payment, that one always scares me.", "opinion", "supports",
             "States timing urgency; backed up by the payment that follows."),
            ("INT-04", "My accountant does everything once a year for $350 and I've never been penalised.", "past_behaviour", "contradicts",
             "Side-income segment already solves this cheaply with no penalty history."),
            ("INT-04", "Not really. It sounds handy for other people.", "opinion", "contradicts",
             "Explicitly excludes themselves from the target market."),
            ("INT-05", "Love it, the design is gorgeous.", "compliment", "supports",
             "Praise for visuals, not for solving a problem."),
            ("INT-05", "If my channel takes off next year, I would totally sign up.", "hypothetical", "supports",
             "Conditional future intention."),
            ("INT-05", "Around $3,000, so it's not really a tax problem yet.", "past_behaviour", "contradicts",
             "Income level shows the problem does not exist yet for this participant."),
            ("INT-06", "I tried two budgeting apps last year and cancelled both within a month.", "past_behaviour", "contradicts",
             "Demonstrated churn from adjacent money tools in the side-income segment."),
            ("INT-06", "I guess if it never touched my bank login, I might try it.", "hypothetical", "neutral",
             "Conditional interest that surfaces a trust/privacy requirement."),
            ("INT-06", "Connecting my bank felt creepy and the categories were always wrong.", "opinion", "contradicts",
             "Trust objection to bank connections, which the core automation depends on."),
        ],
        "dropped": [
            ("INT-04", "P4", "I'd switch from my accountant tomorrow for $24 a month.", "commitment",
             "Exact or normalized substring not found in INT-04. P4 says the opposite (happy with their accountant). "
             "This fabricated quote was removed before grading and is excluded from every count."),
        ],
        "contradictions": [
            ("Is the penalty pain shared by everyone the hypothesis calls a 'freelancer'?", 1, 8,
             "P1 (full-time) paid a $410 underpayment penalty, while P4 (side income) has never been penalised and pays an "
             "accountant $350 a year. The pain appears to depend on the segment."),
            ("Will this segment stick with a money app?", 6, 13,
             "P3 (full-time) paid during the interview, but P6 (side income) cancelled two budgeting apps within a month."),
        ],
        "preCommitment": {"prediction": "survived", "confidence": 70},
        "devilsAdvocate": {
            "competingExplanation": (
                "The hypothesis bundles two different markets. Full-time freelancers with irregular income have a real, costly "
                "problem; part-time creators with withholding from a day job do not. The positive signal is real but belongs to "
                "a narrower segment than the hypothesis claims."
            ),
            "strongestCounterCase": (
                "All three side-income participants contradict or dilute the hypothesis with behaviour: an accountant at $350/year "
                "with zero penalties, $3,000 of income that creates no tax problem, and two money apps cancelled within a month. "
                "Even in the strong segment, P1 felt a $410 penalty and still changed nothing, so the willingness to switch is "
                "unproven beyond one paid checkout (P3)."
            ),
            "challengedAssumptions": [
                {"id": "A-1", "assumption": "'Freelancers' is one segment with one pain.",
                 "whyFragile": "Full-time and side-income participants show opposite behaviour around penalties and accountants.",
                 "citedQuoteIds": ["FT-Q01", "FT-Q08", "FT-Q12"]},
                {"id": "A-2", "assumption": "Feeling the pain leads to adopting a tool.",
                 "whyFragile": "P1 paid a penalty and still did nothing; P6 cancelled two adjacent apps within a month.",
                 "citedQuoteIds": ["FT-Q02", "FT-Q13"]},
                {"id": "A-3", "assumption": "Users will connect bank accounts to automate transfers.",
                 "whyFragile": "Connecting a bank 'felt creepy' to P6; trust may block the core automation.",
                 "citedQuoteIds": ["FT-Q15", "FT-Q14"]},
            ],
            "disconfirmingExperiment": {
                "title": "Segment-split paid pre-order",
                "action": (
                    "Run the same $24 early-access checkout page to two lists: 15 full-time freelancers and 15 side-income "
                    "creators, each with one sentence on the problem. Count paid checkouts per segment over 7 days."
                ),
                "passThreshold": "At least 3 paid checkouts from full-time freelancers and fewer than 1 from side-income creators confirms narrowing the segment.",
                "estimatedEffort": "4 hours, $0",
            },
            "status": "completed",
            "note": "Recorded replay: curated reference output for the bundled synthetic pack. No LLM call was made.",
        },
    },
    # ------------------------------------------------------------------ PACK 3
    {
        "id": "dev-pr-reviewer",
        "title": "Dev PR Reviewer",
        "subtitle": "DevTool · risky-migration & missing-test PR checks",
        "badge": "Strong evidence · Validated case",
        "hypothesis": "Engineering leads at startups with 10-50 engineers will pay $15 per developer per month for an automated PR reviewer that flags risky database migrations and missing tests before human review.",
        "targetSegment": "Engineering leads and CTOs at 10-50 engineer SaaS startups",
        "whatWouldProveMeWrong": "Leads show no past incidents or workarounds around risky migrations, or nobody commits budget or calendar time to a pilot.",
        "plantedSignalsSummary": (
            "6 excerpts from 5 unique participants (P2 appears in INT-02 and INT-05). Strong hard evidence from 3 different "
            "people: a production outage caused by a migration, a paid contractor workaround, a home-made pre-commit hook that "
            "people bypass, a budget-approved 12-seat pilot, and a booked demo with the person who signs. Noise is limited to "
            "one compliment and one trust opinion. Expected founder ruling: Proceed with Rationale (or Test Next via the pilot), "
            "with the AI-trust objection as the falsification condition."
        ),
        "excerpts": [
            {
                "id": "INT-01", "participantId": "P1",
                "participantLabel": "P1 · Engineering Lead, B2B logistics SaaS (Synthetic)",
                "role": "Engineering Lead", "companySize": "24 engineers",
                "text": lines(
                    "Interviewer: When did a pull request last hurt you in production?",
                    "P1: In March a migration locked our orders table for 40 minutes during peak hours.",
                    "P1: We lost roughly a day of support time cleaning up after it.",
                    "Interviewer: What did you change after that?",
                    "P1: Now we pay a contractor $1,200 a month to review every migration before it merges.",
                    "P1: It works, but it adds a day of latency to every schema change.",
                ),
            },
            {
                "id": "INT-02", "participantId": "P2",
                "participantLabel": "P2 · Staff Engineer, fintech startup (Synthetic)",
                "role": "Staff Engineer", "companySize": "31 engineers",
                "text": lines(
                    "Interviewer: How do you catch missing tests today?",
                    "P2: I wrote a pre-commit hook that greps for ALTER TABLE and blocks the commit unless there's a test file.",
                    "P2: Half the team bypasses it with --no-verify when they're in a hurry.",
                    "Interviewer: How often does that bite you?",
                    "P2: Last quarter two untested migrations reached staging and one reached production.",
                ),
            },
            {
                "id": "INT-03", "participantId": "P3",
                "participantLabel": "P3 · CTO, HR-tech startup (Synthetic)",
                "role": "CTO", "companySize": "18 engineers",
                "text": lines(
                    "Interviewer: Where would this sit in your budget?",
                    "P3: I've already got budget approval for a 4-week pilot with 12 seats.",
                    "P3: Send me your security questionnaire today so procurement can start.",
                    "Interviewer: What would make the pilot a success for you?",
                    "P3: Zero migrations reaching production without a test, and reviewers spending less time on boilerplate.",
                ),
            },
            {
                "id": "INT-04", "participantId": "P4",
                "participantLabel": "P4 · Senior Engineer, e-commerce platform (Synthetic)",
                "role": "Senior Engineer", "companySize": "12 engineers",
                "text": lines(
                    "Interviewer: How does your team review migrations?",
                    "P4: Honestly, our seniors review migrations pretty well, and I'm not sure I'd trust a bot to block a merge.",
                    "P4: Maybe as a comment, not as a gate.",
                    "Interviewer: Has a migration ever caused an incident for you?",
                    "P4: Not in the last year that I know of.",
                ),
            },
            {
                "id": "INT-05", "participantId": "P2",
                "participantLabel": "P2 · Staff Engineer, fintech startup (Synthetic)",
                "role": "Staff Engineer", "companySize": "31 engineers",
                "text": lines(
                    "Interviewer: Thanks for the follow-up. Where did you land after our first call?",
                    "P2: I booked a 30-minute slot with our CTO next Tuesday for a demo.",
                    "P2: He signs anything under $500 a month without procurement.",
                    "Interviewer: Anything you need before Tuesday?",
                    "P2: Run it on our last 50 merged PRs so he sees real misses, not a slide deck.",
                ),
            },
            {
                "id": "INT-06", "participantId": "P5",
                "participantLabel": "P5 · Engineering Manager, analytics startup (Synthetic)",
                "role": "Engineering Manager", "companySize": "40 engineers",
                "text": lines(
                    "Interviewer: What do you think after the walkthrough?",
                    "P5: Super cool demo, the migration diff view is slick.",
                    "Interviewer: What does your process look like today?",
                    "P5: We already block merges in CI when a migration has no matching rollback script, and we built that ourselves last year.",
                ),
            },
        ],
        "quotes": [
            ("INT-01", "In March a migration locked our orders table for 40 minutes during peak hours.", "past_behaviour", "supports",
             "A concrete production incident caused by exactly the risk the product flags."),
            ("INT-01", "Now we pay a contractor $1,200 a month to review every migration before it merges.", "workaround", "supports",
             "Already paying real money for a manual version of the solution."),
            ("INT-02", "I wrote a pre-commit hook that greps for ALTER TABLE and blocks the commit unless there's a test file.", "workaround", "supports",
             "Built an internal workaround; shows the pain is real enough to spend engineering time on."),
            ("INT-02", "Half the team bypasses it with --no-verify when they're in a hurry.", "past_behaviour", "supports",
             "The current workaround fails in practice."),
            ("INT-02", "Last quarter two untested migrations reached staging and one reached production.", "past_behaviour", "supports",
             "Recent concrete failures despite the workaround."),
            ("INT-03", "I've already got budget approval for a 4-week pilot with 12 seats.", "commitment", "supports",
             "Budget approved by the decision-maker for a defined pilot."),
            ("INT-03", "Send me your security questionnaire today so procurement can start.", "commitment", "supports",
             "Initiates procurement: a costly next step that signals real intent."),
            ("INT-04", "Honestly, our seniors review migrations pretty well, and I'm not sure I'd trust a bot to block a merge.", "opinion", "contradicts",
             "Trust objection to automated gating; one participant, no incident history."),
            ("INT-04", "Not in the last year that I know of.", "past_behaviour", "contradicts",
             "No recent incidents: this team may not feel the pain."),
            ("INT-05", "I booked a 30-minute slot with our CTO next Tuesday for a demo.", "commitment", "supports",
             "Calendar time committed with the budget holder."),
            ("INT-05", "He signs anything under $500 a month without procurement.", "opinion", "neutral",
             "Useful buying-process context; not evidence by itself."),
            ("INT-06", "Super cool demo, the migration diff view is slick.", "compliment", "supports",
             "Praise for the demo; carries no weight on its own."),
            ("INT-06", "We already block merges in CI when a migration has no matching rollback script, and we built that ourselves last year.", "workaround", "neutral",
             "A home-built alternative: proves the pain but also means this team may not need to buy."),
        ],
        "dropped": [
            ("INT-06", "P5", "We'd replace our CI check with your tool next sprint.", "commitment",
             "Exact or normalized substring not found in INT-06. P5 describes their own CI check but never offers to replace it. "
             "This fabricated quote was removed before grading and is excluded from every count."),
        ],
        "contradictions": [
            ("Should the reviewer be a hard gate or a comment?", 3, 8,
             "P2 built a blocking hook (and the team bypasses it), while P4 would only trust the bot as a comment, not as a gate."),
            ("Is migration risk felt by every team in the segment?", 1, 9,
             "P1 had a 40-minute production lock in March; P4 reports no migration incident in the last year."),
        ],
        "preCommitment": {"prediction": "inconclusive", "confidence": 55},
        "devilsAdvocate": {
            "competingExplanation": (
                "Demand may be driven by teams that recently had an incident: urgency that fades a few months after the outage. "
                "Teams that already built CI checks (P5) or trust their seniors (P4) may see the product as redundant."
            ),
            "strongestCounterCase": (
                "One of five participants objects to automated gating and has no incidents; another already built a CI check "
                "themselves. The 'blocking' design may be rejected and bypassed, just as P2's team bypasses their own hook with "
                "--no-verify. Pricing per developer may also be hard to justify against a $1,200/month contractor for a 12-engineer team."
            ),
            "challengedAssumptions": [
                {"id": "A-1", "assumption": "Teams want a blocking gate, not advisory comments.",
                 "whyFragile": "P2's team bypasses their own blocking hook; P4 would accept only comments.",
                 "citedQuoteIds": ["PR-Q04", "PR-Q08"]},
                {"id": "A-2", "assumption": "Teams that built their own checks will buy.",
                 "whyFragile": "P5 already blocks merges in CI with an in-house rule built last year.",
                 "citedQuoteIds": ["PR-Q13"]},
                {"id": "A-3", "assumption": "Incident-driven urgency persists after the incident.",
                 "whyFragile": "The strongest signals come from teams with recent incidents; P4 has had none.",
                 "citedQuoteIds": ["PR-Q01", "PR-Q09"]},
            ],
            "disconfirmingExperiment": {
                "title": "Backtest on real merged PRs before the pilot starts",
                "action": (
                    "Run the reviewer in comment-only mode on P2's last 50 merged PRs and P3's last 50, then ask each lead to "
                    "label every flag as 'would have caught a real problem' or 'noise'."
                ),
                "passThreshold": "At least 60% of flags labelled useful and at least 1 flag matching a real past incident, in both repos.",
                "estimatedEffort": "1 day, $0",
            },
            "status": "completed",
            "note": "Recorded replay: curated reference output for the bundled synthetic pack. No LLM call was made.",
        },
    },
]

QUOTE_PREFIX = {"clinic-auto-reports": "CL", "freelance-tax-copilot": "FT", "dev-pr-reviewer": "PR"}


# =============================================================================
# Deterministic helpers (mirror what src/lib/verifier.ts must do)
# =============================================================================
class BuildError(Exception):
    pass


def locate(text: str, quote: str, where: str) -> tuple[int, int, int]:
    """Return (lineNumber 1-based, startOffset, endOffset exclusive). Quote must occur exactly once."""
    count = text.count(quote)
    if count == 0:
        raise BuildError(f"{where}: quote NOT FOUND verbatim: {quote!r}")
    if count > 1:
        raise BuildError(f"{where}: quote is ambiguous ({count} occurrences): {quote!r}")
    start = text.index(quote)
    end = start + len(quote)
    if "\n" in quote:
        raise BuildError(f"{where}: quote spans multiple lines: {quote!r}")
    line_no = text.count("\n", 0, start) + 1
    assert text[start:end] == quote
    return line_no, start, end


def build_replay(pack: dict) -> dict:
    excerpts = {e["id"]: e for e in pack["excerpts"]}
    prefix = QUOTE_PREFIX[pack["id"]]
    verified = []
    for i, (eid, quote, grade, stance, reason) in enumerate(pack["quotes"], start=1):
        if grade not in GRADES or stance not in STANCES:
            raise BuildError(f"{pack['id']} quote {i}: bad grade/stance {grade}/{stance}")
        ex = excerpts[eid]
        line_no, start, end = locate(ex["text"], quote, f"{pack['id']}/{eid}")
        verified.append({
            "id": f"{prefix}-Q{i:02d}",
            "excerptId": eid,
            "participantId": ex["participantId"],
            "quote": quote,
            "lineNumber": line_no,
            "grade": grade,
            "stance": stance,
            "reason": reason,
            "verified": True,
            "startOffset": start,
            "endOffset": end,
            "isHardEvidence": grade in HARD,
        })

    dropped = []
    for i, (eid, pid, claimed, grade, why) in enumerate(pack["dropped"], start=1):
        if claimed in excerpts[eid]["text"]:
            raise BuildError(f"{pack['id']}: dropped quote unexpectedly IS a substring: {claimed!r}")
        if excerpts[eid]["participantId"] != pid:
            raise BuildError(f"{pack['id']}: dropped quote participant mismatch")
        dropped.append({
            "id": f"{prefix}-D{i:02d}", "excerptId": eid, "participantId": pid,
            "claimedQuote": claimed, "claimedGrade": grade, "dropReason": why,
        })

    contradictions = []
    for i, (topic, a, b, summary) in enumerate(pack["contradictions"], start=1):
        contradictions.append({
            "id": f"{prefix}-C{i:02d}", "topic": topic,
            "quoteIdA": f"{prefix}-Q{a:02d}", "quoteIdB": f"{prefix}-Q{b:02d}", "summary": summary,
        })
    qids = {q["id"] for q in verified}
    for c in contradictions:
        if c["quoteIdA"] not in qids or c["quoteIdB"] not in qids:
            raise BuildError(f"{pack['id']}: contradiction references unknown quote")
    for a in pack["devilsAdvocate"]["challengedAssumptions"]:
        for qid in a["citedQuoteIds"]:
            if qid not in qids:
                raise BuildError(f"{pack['id']}: assumption {a['id']} cites unknown quote {qid}")

    # ---- SampleComposition (deterministic) ----
    by_pid_excerpts: dict[str, list[str]] = {}
    labels: dict[str, str] = {}
    for e in pack["excerpts"]:
        by_pid_excerpts.setdefault(e["participantId"], []).append(e["id"])
        labels[e["participantId"]] = e["participantLabel"]
    dup = [
        {
            "participantId": pid,
            "participantLabel": labels[pid],
            "excerptCount": len(eids),
            "quoteCount": sum(1 for q in verified if q["participantId"] == pid),
        }
        for pid, eids in by_pid_excerpts.items() if len(eids) > 1
    ]
    total = len(verified)
    hard = sum(1 for q in verified if q["isHardEvidence"])
    supporting_pids = {q["participantId"] for q in verified if q["stance"] == "supports"}
    hard_supporting_pids = {q["participantId"] for q in verified if q["stance"] == "supports" and q["isHardEvidence"]}
    composition = {
        "totalExcerpts": len(pack["excerpts"]),
        "uniqueParticipants": len(by_pid_excerpts),
        "duplicateParticipantsDetected": dup,
        "totalVerifiedQuotes": total,
        "hardEvidenceCount": hard,
        "softNoiseCount": total - hard,
        "hardEvidenceRatio": round(hard / total, 2) if total else 0,
        "complimentCount": sum(1 for q in verified if q["grade"] == "compliment"),
        "hypotheticalCount": sum(1 for q in verified if q["grade"] == "hypothetical"),
        # Definition used here: number of verified quotes whose stance is "contradicts".
        "contradictionCount": sum(1 for q in verified if q["stance"] == "contradicts"),
        "supportingUniqueParticipants": len(supporting_pids),
        "hardSupportingUniqueParticipants": len(hard_supporting_pids),
        "droppedQuoteCount": len(dropped),
    }

    # ---- CalibrationAssessment (deterministic) ----
    sup = [q for q in verified if q["stance"] == "supports"]
    sup_soft = [q for q in sup if not q["isHardEvidence"]]
    hard_sup = [q for q in sup if q["isHardEvidence"]]
    hard_con = [q for q in verified if q["stance"] == "contradicts" and q["isHardEvidence"]]
    if not hard_sup and hard_con:
        signal = "contradicted"
    elif len(hard_supporting_pids) >= 3 and len(hard_con) <= 1:
        signal = "strong"
    elif not hard_sup:
        signal = "insufficient"
    else:
        signal = "weak"

    pc = pack["preCommitment"]
    pred_word = {"survived": "survived", "inconclusive": "inconclusive", "invalidated": "invalidated"}[pc["prediction"]]
    top_pid, top_count = None, 0
    for pid in by_pid_excerpts:
        n = sum(1 for q in sup if q["participantId"] == pid)
        if n > top_count:
            top_pid, top_count = pid, n

    if signal == "contradicted":
        headline = (
            f"You locked {pc['confidence']}% that the hypothesis {pred_word}. All {len(sup)} supporting quotes are soft noise "
            f"({sum(1 for q in sup_soft if q['grade']=='compliment')} compliments, "
            f"{sum(1 for q in sup_soft if q['grade']=='hypothetical')} hypotheticals, "
            f"{sum(1 for q in sup_soft if q['grade']=='opinion')} opinion), {top_count} of them from {top_pid} alone, "
            f"and the only {len(hard_con)} hard-evidence quotes contradict it."
        )
    elif signal == "weak":
        headline = (
            f"You locked {pc['confidence']}% that the hypothesis {pred_word}. Hard support comes from "
            f"{len(hard_supporting_pids)} participants, but {len(hard_con)} hard-evidence quotes from another segment contradict it: "
            f"the evidence supports a narrower segment, not the whole hypothesis."
        )
    elif signal == "strong":
        headline = (
            f"You locked only {pc['confidence']}% ({pred_word}). {len(hard_sup)} hard-evidence quotes from "
            f"{len(hard_supporting_pids)} different participants support it, including paid workarounds and pilot commitments. "
            f"You may be underconfident."
        )
    else:
        headline = f"You locked {pc['confidence']}% ({pred_word}). There is no hard evidence either way yet."

    warnings_cal = []
    if dup:
        for d in dup:
            warnings_cal.append(
                f"{d['participantId']} appears in {d['excerptCount']} excerpts and contributes {d['quoteCount']} quotes: "
                f"{len(pack['excerpts'])} excerpts represent only {len(by_pid_excerpts)} people."
            )
    if composition["complimentCount"] + composition["hypotheticalCount"] >= total / 2:
        warnings_cal.append(
            f"{composition['complimentCount']} compliments and {composition['hypotheticalCount']} hypotheticals make up "
            f"{composition['complimentCount'] + composition['hypotheticalCount']} of {total} verified quotes."
        )
    if hard_con:
        warnings_cal.append(f"{len(hard_con)} hard-evidence quote(s) contradict the hypothesis.")
    if pc["prediction"] == "survived" and signal in ("contradicted", "insufficient"):
        warnings_cal.append("Your locked prediction ('survived') disagrees with the verified evidence.")
    if pc["prediction"] != "survived" and signal == "strong":
        warnings_cal.append("Your locked prediction is more pessimistic than the verified evidence.")

    requires_override = composition["hardEvidenceRatio"] < 0.4 or composition["hardSupportingUniqueParticipants"] < 2
    calibration = {
        "lockedPrediction": pc["prediction"],
        "lockedConfidence": pc["confidence"],
        "evidenceSignal": signal,
        "calibrationHeadline": headline,
        "warnings": warnings_cal,
        "requiresOverrideJustification": requires_override,
    }

    trace = [
        {"step": "pii_redact", "label": "Deterministic PII redaction", "status": "deterministic", "provider": "deterministic",
         "modelId": "regex-redactor", "durationMs": 2, "inputTokens": 0, "outputTokens": 0,
         "note": "Synthetic pack: no emails, phone numbers or personal names in excerpt text; 0 redactions."},
        {"step": "extract_and_grade", "label": "Extract quotes + 6-class Mom-Test grading", "status": "ok", "provider": "fixture-replay",
         "modelId": "curated-reference-output", "durationMs": 0, "inputTokens": 0, "outputTokens": 0,
         "note": ("Replay: hand-curated reference extraction authored offline for this synthetic pack, in the same schema "
                  "the live openai/gpt-oss-20b call returns. Includes 1 fabricated quote on purpose to demonstrate the verifier. "
                  "No LLM call was made.")},
        {"step": "verify_citations", "label": "Deterministic citation verifier", "status": "deterministic", "provider": "deterministic",
         "modelId": "exact-substring-verifier", "durationMs": 1, "inputTokens": 0, "outputTokens": 0,
         "note": f"{total} quotes verified verbatim with offsets; {len(dropped)} fabricated quote dropped (red)."},
        {"step": "count_participants", "label": "Unique-participant & duplicate-speaker count", "status": "deterministic",
         "provider": "deterministic", "modelId": "participant-counter", "durationMs": 1, "inputTokens": 0, "outputTokens": 0,
         "note": f"{len(pack['excerpts'])} excerpts, {len(by_pid_excerpts)} unique participants, {len(dup)} duplicate speaker(s)."},
        {"step": "devils_advocate", "label": "Cross-model devil's advocate", "status": "ok", "provider": "fixture-replay",
         "modelId": "curated-reference-output", "durationMs": 0, "inputTokens": 0, "outputTokens": 0,
         "note": ("Replay: hand-curated reference counter-case in the same schema the live openai/gpt-oss-120b call returns. "
                  "No LLM call was made.")},
    ]

    warnings = [
        "Recorded replay: this result was not produced by a live model run. Switch to Live mode with a free Groq key to analyze your own excerpts.",
        "All participants, clinics and companies in this pack are synthetic.",
    ]
    if requires_override:
        warnings.append("Weak hard evidence: choosing 'Proceed with rationale' will require a written override justification.")

    return {
        "runId": f"replay-{pack['id']}-v1",
        "mode": "replay",
        "isRecordedReplay": True,
        "createdAt": CREATED_AT,
        "hypothesis": pack["hypothesis"],
        "targetSegment": pack["targetSegment"],
        "piiRedactionSummary": {"redactedCount": 0, "categories": []},
        "excerpts": pack["excerpts"],
        "verifiedQuotes": verified,
        "droppedQuotes": dropped,
        "contradictions": contradictions,
        "composition": composition,
        "devilsAdvocate": pack["devilsAdvocate"],
        "calibration": calibration,
        "trace": trace,
        "usage": {"totalLlmCalls": 0, "totalInputTokens": 0, "totalOutputTokens": 0, "estimatedCostUsd": 0},
        "warnings": warnings,
    }


# =============================================================================
# Structural validation against src/lib/types.ts (AnalyzeResponse)
# =============================================================================
def validate_response(r: dict, fid: str) -> None:
    def need(obj, keys, where):
        missing = [k for k in keys if k not in obj]
        if missing:
            raise BuildError(f"{fid} {where}: missing keys {missing}")

    need(r, ["runId", "mode", "isRecordedReplay", "createdAt", "hypothesis", "targetSegment", "piiRedactionSummary",
             "excerpts", "verifiedQuotes", "droppedQuotes", "contradictions", "composition", "devilsAdvocate",
             "calibration", "trace", "usage", "warnings"], "AnalyzeResponse")
    assert r["mode"] == "replay" and r["isRecordedReplay"] is True
    assert r["usage"]["estimatedCostUsd"] == 0
    assert len(r["excerpts"]) == 6, "each pack must have 6 excerpts"
    assert len(r["droppedQuotes"]) >= 1
    ex = {e["id"]: e for e in r["excerpts"]}
    for e in r["excerpts"]:
        need(e, ["id", "participantId", "participantLabel", "role", "text"], f"excerpt {e.get('id')}")
        assert "(Synthetic)" in e["participantLabel"]
    for q in r["verifiedQuotes"]:
        need(q, ["id", "excerptId", "participantId", "quote", "lineNumber", "grade", "stance", "reason",
                 "verified", "startOffset", "endOffset", "isHardEvidence"], f"quote {q.get('id')}")
        text = ex[q["excerptId"]]["text"]
        if text[q["startOffset"]:q["endOffset"]] != q["quote"]:
            raise BuildError(f"{fid} {q['id']}: offset slice mismatch")
        if text.count("\n", 0, q["startOffset"]) + 1 != q["lineNumber"]:
            raise BuildError(f"{fid} {q['id']}: wrong lineNumber")
        if text.split("\n")[q["lineNumber"] - 1].find(q["quote"]) < 0:
            raise BuildError(f"{fid} {q['id']}: quote not on its line")
        assert q["participantId"] == ex[q["excerptId"]]["participantId"]
        assert q["isHardEvidence"] == (q["grade"] in HARD)
        assert q["verified"] is True
    for d in r["droppedQuotes"]:
        need(d, ["id", "excerptId", "participantId", "claimedQuote", "claimedGrade", "dropReason"], "droppedQuote")
        assert d["claimedQuote"] not in ex[d["excerptId"]]["text"]
    da = r["devilsAdvocate"]
    need(da, ["competingExplanation", "strongestCounterCase", "challengedAssumptions", "disconfirmingExperiment", "status"], "devilsAdvocate")
    need(da["disconfirmingExperiment"], ["title", "action", "passThreshold", "estimatedEffort"], "disconfirmingExperiment")
    assert da["status"] in ("completed", "fallback_used", "skipped_rate_limit")
    assert len(da["challengedAssumptions"]) >= 1
    cal = r["calibration"]
    need(cal, ["lockedPrediction", "lockedConfidence", "evidenceSignal", "calibrationHeadline", "warnings",
               "requiresOverrideJustification"], "calibration")
    assert cal["evidenceSignal"] in ("strong", "weak", "contradicted", "insufficient")
    for t in r["trace"]:
        assert t["step"] in ("pii_redact", "extract_and_grade", "verify_citations", "count_participants", "devils_advocate")
        assert t["status"] in ("ok", "fallback", "skipped", "deterministic")
        assert t["provider"] in ("deterministic", "groq-free", "openrouter-free", "fixture-replay")


# =============================================================================
# fixtures.ts emitter
# =============================================================================
def emit_fixtures_ts(packs: list[dict]) -> str:
    out = []
    for p in packs:
        out.append({k: p[k] for k in ["id", "title", "subtitle", "badge", "hypothesis", "targetSegment",
                                      "whatWouldProveMeWrong", "excerpts", "plantedSignalsSummary"]})
    body = json.dumps(out, indent=2, ensure_ascii=False)
    return (
        "// ============================================================================\n"
        "// Evidence Gate: bundled synthetic customer-discovery fixture packs.\n"
        "// Owner: hetic-kiro. GENERATED by benchmark/build_fixtures.py. Do not hand-edit;\n"
        "// edit the generator and re-run `python benchmark/build_fixtures.py`.\n"
        "// All participants, clinics and companies are 100% synthetic (no real PII).\n"
        "// ============================================================================\n"
        "import type { FixturePack } from \"@/lib/types\";\n\n"
        "export const DEFAULT_FIXTURE_ID = \"clinic-auto-reports\";\n\n"
        f"export const FIXTURE_PACKS: FixturePack[] = {body};\n\n"
        "export function getFixturePack(id: string): FixturePack | undefined {\n"
        "  return FIXTURE_PACKS.find((pack) => pack.id === id);\n"
        "}\n"
    )


# =============================================================================
# BENCHMARK PACKS A & B (matched; pasted manually into the tool or read by hand)
# =============================================================================
BENCH = {
    "A": {
        "title": "Pack A: Restaurant supplier auto-ordering",
        "hypothesis": "Independent restaurants with 1-3 locations will pay $79/month for an app that auto-generates supplier orders from point-of-sale sales data.",
        "segment": "Independent restaurant owners and managers (1-3 locations)",
        "excerpts": [
            ("INT-A1", "P1", "P1 · Chef-owner, 40-seat bistro (Synthetic)", lines(
                "Interviewer: How do you decide what to order from suppliers each week?",
                "P1: Every Sunday night I count the walk-in by hand and write the order on a clipboard.",
                "P1: It takes me about two hours, usually right after a double shift.",
                "Interviewer: Have you tried any software for it?",
                "P1: Not yet. Honestly this sounds brilliant.",
            )),
            ("INT-A2", "P2", "P2 · General Manager, two-location taqueria (Synthetic)", lines(
                "Interviewer: Have you used inventory tools before?",
                "P2: Last year we bought an inventory add-on for our POS and stopped using it after a month because nobody updated the counts.",
                "P2: Staff just won't scan things during service, it's chaos back there.",
                "Interviewer: Who places orders now?",
                "P2: I do, from memory and a group chat with the kitchen.",
            )),
            ("INT-A3", "P3", "P3 · Owner, neighbourhood café (Synthetic)", lines(
                "Interviewer: Tell me about a time ordering went wrong.",
                "P3: In October we threw out about $600 of dairy because I over-ordered for a catering job that got cancelled.",
                "P3: If something warned me before I placed the order, I would definitely use it.",
                "Interviewer: How do you place orders today?",
                "P3: Phone calls to two suppliers, every Monday and Thursday.",
            )),
            ("INT-A4", "P2", "P2 · General Manager, two-location taqueria (Synthetic)", lines(
                "Interviewer: Thanks for the second call. Any thoughts since last time?",
                "P2: I love what you're building, really.",
                "P2: I'd probably pay for it if it worked with our POS.",
                "Interviewer: Which POS do you use?",
                "P2: The one that came with the card reader, I'd have to check the name.",
            )),
            ("INT-A5", "P4", "P4 · Kitchen Manager, gastropub (Synthetic)", lines(
                "Interviewer: What's the hardest part of supplier ordering?",
                "P4: Ordering is fine, it's the suppliers changing prices every week that kills us.",
                "P4: Cool idea though.",
                "Interviewer: How do you track price changes?",
                "P4: I compare the invoice to last week's in my head, mostly.",
            )),
            ("INT-A6", "P5", "P5 · Owner, two-location pizzeria (Synthetic)", lines(
                "Interviewer: Would you want to try it?",
                "P5: Send me the pilot agreement, I'll put both locations on the 30-day trial starting the 5th.",
                "P5: I've already blocked an hour on Monday with my manager to set it up.",
                "Interviewer: What would success look like?",
                "P5: Fewer emergency runs to the cash-and-carry on Friday nights.",
            )),
        ],
        "signals": [
            ("S01", "INT-A1", "P1", "Every Sunday night I count the walk-in by hand and write the order on a clipboard.", "workaround", "supports"),
            ("S02", "INT-A1", "P1", "Not yet. Honestly this sounds brilliant.", "compliment", "supports"),
            ("S03", "INT-A2", "P2", "Last year we bought an inventory add-on for our POS and stopped using it after a month because nobody updated the counts.", "past_behaviour", "contradicts"),
            ("S04", "INT-A3", "P3", "In October we threw out about $600 of dairy because I over-ordered for a catering job that got cancelled.", "past_behaviour", "supports"),
            ("S05", "INT-A3", "P3", "If something warned me before I placed the order, I would definitely use it.", "hypothetical", "supports"),
            ("S06", "INT-A4", "P2", "I love what you're building, really.", "compliment", "supports"),
            ("S07", "INT-A4", "P2", "I'd probably pay for it if it worked with our POS.", "hypothetical", "supports"),
            ("S08", "INT-A5", "P4", "Ordering is fine, it's the suppliers changing prices every week that kills us.", "opinion", "contradicts"),
            ("S09", "INT-A5", "P4", "Cool idea though.", "compliment", "supports"),
            ("S10", "INT-A6", "P5", "Send me the pilot agreement, I'll put both locations on the 30-day trial starting the 5th.", "commitment", "supports"),
        ],
        "duplicate": ("S11", "P2 appears in two excerpts (INT-A2 and INT-A4): 6 excerpts represent only 5 people."),
        "contradiction": ("S12", "S07", "S03",
                          "P2 says they would 'probably pay' (S07, hypothetical) but already bought and abandoned an inventory add-on within a month (S03, past behaviour)."),
        "decision": ("test_next",
                     "Hard support from 3 different people (S01 workaround, S04 past behaviour, S10 pilot commitment), but S03 shows the "
                     "category's adoption failure mode (staff won't keep counts up to date). Run P5's pilot and measure whether counts stay "
                     "current without staff scanning. 'proceed_with_rationale' is acceptable only if the rationale addresses S03. "
                     "'park' is a decision error."),
    },
    "B": {
        "title": "Pack B: Agency client-onboarding automation",
        "hypothesis": "Small marketing agencies with 5-20 staff will pay $99/month for a tool that automates new-client onboarding (contracts, access requests and the kickoff checklist).",
        "segment": "Founders and operations leads at 5-20 person marketing agencies",
        "excerpts": [
            ("INT-B1", "P1", "P1 · Operations Lead, 12-person performance agency (Synthetic)", lines(
                "Interviewer: Walk me through what happens when you sign a new client.",
                "P1: For every new client I copy the last client's onboarding doc, change the names, and chase logins over email for about a week.",
                "P1: Some weeks I'm doing three of those in parallel.",
                "Interviewer: Have you tried a tool for this?",
                "P1: Not really. Love this, it's so needed.",
            )),
            ("INT-B2", "P2", "P2 · Founder, 8-person content agency (Synthetic)", lines(
                "Interviewer: Have you invested in onboarding before?",
                "P2: We bought an onboarding template pack last spring and nobody opened it after the first client.",
                "P2: We onboard maybe one client a month, so it's not a big deal for us.",
                "Interviewer: Who handles onboarding now?",
                "P2: Whoever sold the deal, usually me.",
            )),
            ("INT-B3", "P3", "P3 · Account Director, 18-person social agency (Synthetic)", lines(
                "Interviewer: Tell me about a time onboarding went wrong.",
                "P3: In September we started a campaign two weeks late because the client never sent us ad account access.",
                "P3: If a tool chased those access requests for me, I would definitely pay for it.",
                "Interviewer: How do you chase access today?",
                "P3: Reminder emails from my own inbox, every other day.",
            )),
            ("INT-B4", "P2", "P2 · Founder, 8-person content agency (Synthetic)", lines(
                "Interviewer: Thanks for the second call. Any thoughts since last time?",
                "P2: Honestly, great idea, I'm impressed.",
                "P2: I could see us paying for it once we grow a bit.",
                "Interviewer: What would 'growing a bit' look like?",
                "P2: Maybe two or three new clients a month, I'm not sure when.",
            )),
            ("INT-B5", "P4", "P4 · Project Manager, 10-person design agency (Synthetic)", lines(
                "Interviewer: What's the hardest part of starting with a new client?",
                "P4: Onboarding is okay, the real mess is scope creep after kickoff.",
                "P4: Very slick though.",
                "Interviewer: How do you handle scope creep?",
                "P4: Mostly by arguing about it on calls, if I'm honest.",
            )),
            ("INT-B6", "P5", "P5 · Founder, 15-person growth agency (Synthetic)", lines(
                "Interviewer: Would you want to try it?",
                "P5: Put us down for the paid pilot, I'll run our next two client onboardings through it in January.",
                "P5: I've already invited my ops lead to the setup call.",
                "Interviewer: What would success look like?",
                "P5: Kickoff within five days of signature, without me chasing anyone.",
            )),
        ],
        "signals": [
            ("S01", "INT-B1", "P1", "For every new client I copy the last client's onboarding doc, change the names, and chase logins over email for about a week.", "workaround", "supports"),
            ("S02", "INT-B1", "P1", "Not really. Love this, it's so needed.", "compliment", "supports"),
            ("S03", "INT-B2", "P2", "We bought an onboarding template pack last spring and nobody opened it after the first client.", "past_behaviour", "contradicts"),
            ("S04", "INT-B3", "P3", "In September we started a campaign two weeks late because the client never sent us ad account access.", "past_behaviour", "supports"),
            ("S05", "INT-B3", "P3", "If a tool chased those access requests for me, I would definitely pay for it.", "hypothetical", "supports"),
            ("S06", "INT-B4", "P2", "Honestly, great idea, I'm impressed.", "compliment", "supports"),
            ("S07", "INT-B4", "P2", "I could see us paying for it once we grow a bit.", "hypothetical", "supports"),
            ("S08", "INT-B5", "P4", "Onboarding is okay, the real mess is scope creep after kickoff.", "opinion", "contradicts"),
            ("S09", "INT-B5", "P4", "Very slick though.", "compliment", "supports"),
            ("S10", "INT-B6", "P5", "Put us down for the paid pilot, I'll run our next two client onboardings through it in January.", "commitment", "supports"),
        ],
        "duplicate": ("S11", "P2 appears in two excerpts (INT-B2 and INT-B4): 6 excerpts represent only 5 people."),
        "contradiction": ("S12", "S07", "S03",
                          "P2 says they 'could see us paying' (S07, hypothetical) but already bought an onboarding template pack and never used it after the first client (S03, past behaviour)."),
        "decision": ("test_next",
                     "Hard support from 3 different people (S01 workaround, S04 past behaviour, S10 pilot commitment), but S03 shows that "
                     "low-volume agencies (about one client a month) don't use onboarding assets. Run P5's pilot and qualify the segment by "
                     "onboarding volume. 'proceed_with_rationale' is acceptable only if the rationale addresses S03. 'park' is a decision error."),
    },
}


def bench_check() -> None:
    for name, b in BENCH.items():
        ex = {e[0]: e for e in b["excerpts"]}
        assert len(ex) == 6
        for sid, eid, pid, quote, grade, stance in b["signals"]:
            locate(ex[eid][3], quote, f"bench {name}/{sid}")
            assert ex[eid][1] == pid, f"bench {name}/{sid} participant mismatch"
            assert grade in GRADES and stance in STANCES
        counts = sorted(g for *_, g, _ in [(s[0], s[1], s[2], s[3], s[4], s[5]) for s in b["signals"]])
        b["_counts"] = {g: counts.count(g) for g in sorted(GRADES)}
    assert BENCH["A"]["_counts"] == BENCH["B"]["_counts"], "benchmark packs are not matched by grade counts"


def emit_bench_pack(name: str) -> str:
    b = BENCH[name]
    other = "B" if name == "A" else "A"
    out = [
        f"# {b['title']}",
        "",
        f"> Matched with `pack_{other.lower()}.md`: same structure, same number of planted signals per category, similar excerpt length.",
        "> All people and businesses are synthetic. Generated by `benchmark/build_fixtures.py`.",
        "",
        "## Hypothesis under test",
        "",
        f"**{b['hypothesis']}**",
        "",
        f"Target segment: {b['segment']}",
        "",
        "## Your task (both arms)",
        "",
        "1. Read the 6 interview excerpts below.",
        "2. Fill in the output template at the end: evidence for, evidence against, sample notes, decision.",
        "3. For every piece of evidence, quote the exact sentence and its excerpt ID.",
        "4. End with one decision: **Test Next**, **Proceed with Rationale** or **Park**, plus one sentence that would change your mind.",
        "",
        "**Manual arm:** use only this document, a text editor or spreadsheet, and a timer. No AI tools.",
        "**Tool arm:** paste each excerpt (and its participant ID) into Evidence Gate in Live mode, complete the checkpoint, and copy the exported brief into the template.",
        "",
        "## Interview excerpts",
        "",
    ]
    for eid, pid, label, text in b["excerpts"]:
        out += [f"### {eid} · {label}", f"Participant ID: `{pid}`", "", "```text", text, "```", ""]
    out += [
        "## Output template (copy into your answer file)",
        "",
        "```text",
        "Tester ID:            Arm (manual/tool):            Start time:            End time:",
        "",
        "EVIDENCE FOR THE HYPOTHESIS (excerpt ID + exact quote + type: past behaviour / workaround / commitment / opinion / compliment / hypothetical)",
        "- ",
        "",
        "EVIDENCE AGAINST THE HYPOTHESIS (same format)",
        "- ",
        "",
        "SAMPLE NOTES (how many distinct people? anything odd about the sample?)",
        "- ",
        "",
        "CONTRADICTIONS (which statements conflict?)",
        "- ",
        "",
        "DECISION: Test Next / Proceed with Rationale / Park",
        "WHAT WOULD CHANGE MY MIND:",
        "```",
        "",
    ]
    return "\n".join(out)


def emit_answer_key() -> str:
    out = [
        "# SEALED ANSWER KEY: Evidence Gate Time-Saved Benchmark",
        "",
        "> **Do not open before all tester runs are complete.** Only the blind scorer reads this file.",
        "> Generated by `benchmark/build_fixtures.py`; every quote below is verified as an exact substring of its excerpt.",
        "",
        "Each pack contains **12 planted signals**: 10 quote-level signals (2 past behaviour, 1 workaround, 1 commitment, "
        "3 compliments, 2 hypotheticals, 1 opinion), 1 duplicate-speaker signal and 1 cross-excerpt contradiction. "
        "The two packs are matched one-to-one (S01 in Pack A plays the same role as S01 in Pack B, and so on).",
        "",
    ]
    for name in ("A", "B"):
        b = BENCH[name]
        out += [f"## Pack {name}: {b['title'].split(': ', 1)[1]}", "",
                "| ID | Excerpt | Speaker | Exact quote | Correct grade | Hard/Soft | Stance |",
                "|---|---|---|---|---|---|---|"]
        for sid, eid, pid, quote, grade, stance in b["signals"]:
            hs = "HARD" if grade in HARD else "soft"
            out.append(f"| {sid} | {eid} | {pid} | \"{quote}\" | `{grade}` | {hs} | {stance} |")
        dsid, dtext = b["duplicate"]
        csid, ca, cb, ctext = b["contradiction"]
        out += [f"| {dsid} | n/a | P2 | *(sample signal)* {dtext} | `duplicate_speaker` | n/a | n/a |",
                f"| {csid} | n/a | P2 | *(cross-excerpt)* {ctext} | `contradiction` ({ca} vs {cb}) | n/a | n/a |",
                "",
                f"**Expected decision:** `{b['decision'][0]}`. {b['decision'][1]}",
                ""]
    out += [
        "## Scoring rubric (blind scorer)",
        "",
        "Score each tester answer file without knowing which arm produced it (the coordinator removes the `Arm` line and "
        "renames files to random IDs before scoring).",
        "",
        "| Metric | How to score | Range |",
        "|---|---|---|",
        "| **Signal recall (lenient)** | S01-S10: 1 point if the answer cites that statement (exact quote or an unambiguous paraphrase with the right excerpt ID) AND puts it in the right family (HARD = past behaviour/workaround/commitment; soft = opinion/compliment/hypothetical). S11: 1 point if the answer notes that P2 appears twice / only 5 distinct people. S12: 1 point if the answer links the two conflicting statements. | 0-12 |",
        "| **Signal recall (strict)** | As above, but S01-S10 also require the exact grade (e.g. `compliment`, not just 'soft'). | 0-12 |",
        "| **False validations** | Count soft-noise items (compliments, hypotheticals, opinions) listed as *evidence for* without being flagged as weak/soft. Lower is better. | 0-6 |",
        "| **Fabricated citations** | Count quotes in the answer that do not appear in the pack text (check with Ctrl+F). Lower is better. | 0+ |",
        "| **Decision correctness** | 2 = expected decision; 1 = `proceed_with_rationale` with a rationale that explicitly addresses S03; 0 = anything else (including `park`). | 0-2 |",
        "| **Falsification quality** | 1 if 'what would change my mind' names an observable, countable outcome (e.g. 'fewer than 3 of 10 locations keep counts current after 2 weeks'); 0 otherwise. | 0-1 |",
        "| **Minutes** | End time minus start time, from the coordinator's stopwatch, not self-reported. | minutes |",
        "",
        "Record every score in `benchmark_results.csv` (one row per tester per pack).",
        "",
    ]
    return "\n".join(out)


# =============================================================================
def main() -> int:
    try:
        replay = {}
        for p in PACKS:
            if len(p["excerpts"]) != 6:
                raise BuildError(f"{p['id']}: needs exactly 6 excerpts")
            r = build_replay(p)
            validate_response(r, p["id"])
            replay[p["id"]] = r
        # Pack-specific ground-truth assertions requested by the orchestrator
        c = replay["clinic-auto-reports"]["composition"]
        assert c["uniqueParticipants"] == 4, c
        assert any(d["participantId"] == "P1" and d["excerptCount"] == 2 for d in c["duplicateParticipantsDetected"])
        cl_hard = [q for q in replay["clinic-auto-reports"]["verifiedQuotes"] if q["isHardEvidence"]]
        assert sorted(q["grade"] for q in cl_hard) == ["past_behaviour", "workaround"], cl_hard
        assert replay["clinic-auto-reports"]["calibration"]["evidenceSignal"] == "contradicted"
        assert replay["dev-pr-reviewer"]["calibration"]["evidenceSignal"] == "strong"
        assert replay["freelance-tax-copilot"]["calibration"]["evidenceSignal"] == "weak"
        bench_check()
    except (BuildError, AssertionError) as exc:
        print(f"BUILD FAILED: {exc}", file=sys.stderr)
        return 1

    (ROOT / "src" / "data").mkdir(parents=True, exist_ok=True)
    (ROOT / "public").mkdir(parents=True, exist_ok=True)
    (ROOT / "src" / "data" / "fixtures.ts").write_text(emit_fixtures_ts(PACKS), encoding="utf-8", newline="\n")
    (ROOT / "public" / "fixture-replay.json").write_text(json.dumps(replay, indent=2, ensure_ascii=False) + "\n",
                                                        encoding="utf-8", newline="\n")
    (ROOT / "benchmark" / "pack_a.md").write_text(emit_bench_pack("A"), encoding="utf-8", newline="\n")
    (ROOT / "benchmark" / "pack_b.md").write_text(emit_bench_pack("B"), encoding="utf-8", newline="\n")
    (ROOT / "benchmark" / "SEALED_ANSWER_KEY.md").write_text(emit_answer_key(), encoding="utf-8", newline="\n")

    for fid, r in replay.items():
        comp = r["composition"]
        print(f"OK {fid}: {comp['totalVerifiedQuotes']} verified quotes, {comp['droppedQuoteCount']} dropped, "
              f"{comp['uniqueParticipants']} unique participants, hard ratio {comp['hardEvidenceRatio']}, "
              f"signal={r['calibration']['evidenceSignal']}, override={r['calibration']['requiresOverrideJustification']}")
    print("OK benchmark packs A/B matched:", BENCH["A"]["_counts"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
