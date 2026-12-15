# Responsible AI

Evidence Gate processes words a founder already has and asks them to rule on one hypothesis. It does not contact interviewees, score them as people, or take an action on their behalf. The public demo uses synthetic packs only.

This is the section the HETIC checklist asks for: data, privacy, limits, bias, and failure. The failure matrix in [`ARCHITECTURE.md`](ARCHITECTURE.md) is the operational version. This page is the one a founder should believe.

## Data we want you to use

| Data | Legal posture | Where it lives |
| :--- | :--- | :--- |
| Three synthetic fixture packs, including `clinic-auto-reports` | Invented people, invented clinics, planted compliments, a duplicated speaker `P1`, a buried contradiction. No customer of a real company. | `src/data/fixtures.ts` and `public/fixture-replay.json` |
| A founder’s own notes, if they ignore the warning | They must have a legal basis. Interviews are often personal data under the EU GDPR even when the topic is software. | In the browser for the session, and in the POST body if they run Live. Not in a database of ours. |
| The ruling they type | Their decision. | Browser memory for the session. The markdown file is downloaded locally. We do not keep a copy. |

The hackathon is governed by French law and the EU GDPR. The demo deployment is built so judges never need to upload a real interview. **Do not paste real names, emails, phone numbers, health details, or anything covered by professional secrecy into the public Vercel project.** Use Replay, or run Live on the synthetic pack.

If you run Live against your own notes on your own machine, with your own free Groq key, you are the controller. Groq (Call 1 and Call 2) and, only on failure, OpenRouter are processors outside this app. We do not sign a data-processing addendum for you, and we do not claim their free tiers are “private.” Read their current terms before you send anything you would not publish. Replay Mode makes zero model calls and is the setting we support for the judge link.

## Privacy design

- **No server database.** No account, no cookie login, no Supabase, no log pipeline that stores excerpt bodies. `console` logging of interview text is a bug.
- **Browser-held state.** The hypothesis, the lock, and the ruling stay on the page. The server answers one request and forgets it.
- **Redaction before the model.** `redactExcerptsPII()` runs in the client preview and again inside `POST /api/analyze` before Call 1. Emails and phone-like numbers become placeholders. `piiRedactionSummary.redactedCount` and `categories` are visible.
- **Redaction is not anonymization.** Names, roles, and company sizes in the prose are still there. A clinic manager’s name in a sentence is not a regex we promise to catch. Synthetic packs avoid that problem by construction. Real notes do not.
- **Keys.** `GROQ_API_KEY` and `OPENROUTER_API_KEY` are server env vars. `.env.local` is gitignored. The health route returns booleans, not secrets.
- **Replay honesty.** A recorded board always has `isRecordedReplay: true` and `mode: "replay"`. We do not dress a cached JSON file up as a live model.

## Limits, said plainly

- **Small N.** Six excerpts is a reading, not a market. `uniqueParticipants` will often be 3 or 4. A high confidence on that sample is the thing the calibration headline is supposed to embarrass.
- **The model cannot tell that someone lied, performed, or was being polite in a way the words do not show.** A grade of `past_behaviour` means the sentence describes a past action. It does not mean the action happened.
- **The substring check misses paraphrases.** If the model rewords a sentence, the quote is dropped. That is the safe direction (no fake citation). It also means a true remark can be missing from the board. The excerpts stay on screen so you can see what was lost. We will not “fix” this with a fuzzy match that reintroduces hallucinations.
- **Grades can be wrong on a real substring.** “We’d probably use it” can be marked `commitment` by mistake. Override the grade in writing, or dismiss the quote. Both stay visible.
- **The critic can be wrong, or absent.** `skipped_rate_limit` means you are looking at verified quotes only. Do not treat a missing counter-case as an all-clear.
- **Calibration is not a statistical interval.** “You locked 82%. Most supporting lines are compliments.” is a comparison we can compute. It is not a p-value and not a forecast of revenue.
- **One hypothesis.** The tool does not reconcile a whole research program, a year’s of calls, or a segment you did not name.
- **English UI.** The guide allows French documentation beside an English summary. The product copy and this submission are English. Excerpt language is whatever you paste; the grader was not validated as a multilingual instrument.
- **Not medical, legal, or financial advice.** The clinic pack is fiction about scheduling software, not about patients.

## Bias

The failure mode we designed for is **one loud voice**. A founder remembers the person who talked the most. `duplicateParticipantsDetected` and `hardSupportingUniqueParticipants` make that visible: two excerpts from `P1` are one person. Quote count and people count are both on the board. Hard grades (`past_behaviour`, `workaround`, `commitment`) and soft grades (`opinion`, `compliment`, `hypothetical`) are counted separately so praise cannot inflate the hard-evidence ratio.

What we do not fix:

- Who the founder chose to interview. A board of six fans is still six fans. The critic’s job is to say the sample is narrow; the founder’s job is to believe it or write why not.
- Stereotype in the model’s grade. A workaround described by one role can be graded differently from the same workaround described by another. Overrides exist because of that. We did not run a bias audit across demographic groups, and we will not claim one.
- Our synthetic packs were written to demonstrate the gate. They are not a representative sample of founders’ customers. The planted signals are documented for the benchmark so a judge can see what “correct” was. They are not evidence about the world.

## Quotas and 429s

Free tiers end. We would rather show the end than hide it.

| What happened | What you should see |
| :--- | :--- |
| Happy live path | Trace: Groq 20B, then Groq 120B. `totalLlmCalls: 2`. Cost line `$0.00`. |
| Groq 429 or 5xx | One OpenRouter `:free` attempt, labeled `fallback_used` if it worked. |
| Fallback also failed on Call 2 | Quotes remain. Critic card says `skipped_rate_limit`. You can rule. |
| No key, or you chose Replay | No request to Groq or OpenRouter. Banner: recorded replay. |
| Daily cap exhausted during a live demo | Switch the UI to Replay. Do not create a second account to dodge the cap, and do not put a card on the provider. |

Planning numbers, re-check on the Groq Limits page the day you deploy: about 100 requests/day and 8K tokens/minute **per model**, 200K tokens/day. OpenRouter `:free` without purchased credits: about 50 requests/day shared. Two calls per live demo is the whole design. There is no per-excerpt fan-out.

A rate-limit banner is part of responsible AI for this hackathon. A spinner that eventually prints a confident board from a silent fallback would not be.

## Failure modes that matter to a person

| Failure | Harm if we were sloppy | What we do |
| :--- | :--- | :--- |
| Hallucinated quote treated as a customer | A sprint justified by a sentence nobody said | Drop it. Show it in red. Demo switch injects one so the path is tested. |
| Compliments counted as demand | Build the wrong feature | Separate grade and a calibration line against the locked confidence. |
| One speaker counted many times | False consensus | Deterministic `participantId` count. |
| Export before the founder thinks | Theater | Lock until decision, challenged assumption, and falsification condition. Thin evidence plus Proceed also needs an override sentence. |
| Real personal data in a judge’s browser session on a shared URL | GDPR exposure | Synthetic default. Redaction of emails and phones. No retention. Live keys omitted on the public deploy. |
| Paid model snuck in to survive a 429 | Disqualification, and a founder who cannot reproduce the run | Allow-list is Groq’s two ids, one `:free` id, and the JSON file. |

## Children, ads, and decisions about people

We do not profile interviewees for advertising, credit, hiring, or access to a service. The “grade” is a label on a sentence in a discovery note. It is not a score on the human who said it.
