import { describe, expect, it } from "vitest";
import { canUnlockExport, renderDecisionBriefMarkdown } from "../src/lib/export";
import { redactExcerptsPII, redactTextPII } from "../src/lib/pii";
import type { AnalyzeResponse, FounderRuling, InterviewExcerpt, RawCandidateQuote } from "../src/lib/types";
import { computeCalibration, verifyCitations } from "../src/lib/verifier";

const excerpts: InterviewExcerpt[] = [
  { id: "A", participantId: "P1", participantLabel: "Participant 1", role: "Buyer", text: "Hello 😀\r\n  “We ran   reports\n every Friday.”\nLooks great!" },
  { id: "B", participantId: "P1", participantLabel: "Participant 1", role: "Buyer", text: "I export CSV each week." },
  { id: "C", participantId: "P2", participantLabel: "Participant 2", role: "Buyer", text: "We never read weekly reports." },
];
const candidate: RawCandidateQuote = {
  id: "Q1", excerptId: "A", participantId: "P1",
  quote: '"we ran reports every friday."', grade: "past_behaviour", stance: "supports", reason: "A recurring task.",
};
const prediction = { prediction: "survived", confidence: 82, lockedAt: "2026-12-15T00:00:00Z" } as const;

describe("PII redaction", () => {
  it("redacts supported patterns, keeps punctuation and line breaks, and is idempotent", () => {
    const source = "Write jane.doe+demo@example.com or +1 (415) 555-2671 ext. 42.\nSee https://example.com?a=1. IBAN GB82 WEST 1234 5698 7654 32 for remittance.\nCard 4111 1111 1111 1111; pilot date 2026-12-15.";
    const expected = "Write [EMAIL] or [PHONE].\nSee [URL]. IBAN [IBAN] for remittance.\nCard [CARD]; pilot date 2026-12-15.";
    expect(redactTextPII(source)).toBe(expected);
    expect(redactTextPII(expected)).toBe(expected);
  });

  it("redacts metadata and aggregates counts without mutating the input or changing source IDs", () => {
    const original = { ...excerpts[0], participantLabel: "buyer@example.com", text: "www.example.com\n555-123-4567" };
    const result = redactExcerptsPII([original]);
    expect(result.excerpts[0]).toMatchObject({ id: "A", participantId: "P1", participantLabel: "[EMAIL]", text: "[URL]\n[PHONE]" });
    expect(result.summary).toEqual({ redactedCount: 3, categories: ["EMAIL", "URL", "PHONE"] });
    expect(original.text).toBe("www.example.com\n555-123-4567");
  });
});

describe("citation verification and calibration", () => {
  it("returns offsets in the original redacted text after normalized matching", () => {
    const { verifiedQuotes } = verifyCitations([candidate], excerpts);
    const quote = verifiedQuotes[0];
    expect(quote.lineNumber).toBe(2);
    expect(quote.startOffset).toBe(excerpts[0].text.indexOf("“"));
    expect(quote.quote).toBe("“We ran   reports\n every Friday.”");
    expect(excerpts[0].text.slice(quote.startOffset, quote.endOffset)).toBe(quote.quote);
  });

  it("drops fabricated quotes, wrong speakers, and duplicate spans before counting", () => {
    const result = verifyCitations([
      candidate,
      { ...candidate, id: "CSV", excerptId: "B", quote: "I export CSV each week.", grade: "workaround" },
      { ...candidate, id: "BAD", quote: "We bought this yesterday.", grade: "commitment" },
      { ...candidate, id: "WRONG", participantId: "P2" },
      { ...candidate, id: "DUPE" },
    ], excerpts);
    expect(result.droppedQuotes.map(({ id }) => id)).toEqual(["BAD", "WRONG", "DUPE"]);
    expect(result.composition).toMatchObject({
      totalExcerpts: 3, uniqueParticipants: 2, totalVerifiedQuotes: 2, droppedQuoteCount: 3,
      supportingUniqueParticipants: 1, hardSupportingUniqueParticipants: 1,
      duplicateParticipantsDetected: [{ participantId: "P1", participantLabel: "Participant 1", excerptCount: 2, quoteCount: 2 }],
    });
  });

  it("warns about limited distinct support, hard counterevidence, and mismatch with the locked belief", () => {
    const { composition, verifiedQuotes } = verifyCitations([
      candidate,
      { ...candidate, id: "SOFT", quote: "Looks great!", grade: "compliment" },
      { ...candidate, id: "COUNTER", quote: "We never read weekly reports.", excerptId: "C", participantId: "P2", stance: "contradicts" },
    ], excerpts);
    const calibration = computeCalibration(prediction, composition, verifiedQuotes);
    expect(calibration).toMatchObject({ lockedConfidence: 82, evidenceSignal: "contradicted", requiresOverrideJustification: true });
    expect(calibration.warnings.join(" ")).toMatch(/distinct participants.*one voice.*contradicts.*locked prediction/);
    const empty = verifyCitations([], excerpts);
    expect(computeCalibration(prediction, empty.composition, [])).toMatchObject({ evidenceSignal: "insufficient", requiresOverrideJustification: true });
  });

  it("does not require a weak-evidence override at exactly 40% hard evidence with two independent supporters", () => {
    const verified = verifyCitations([
      candidate,
      { ...candidate, id: "Q2", excerptId: "C", participantId: "P2", quote: "We never read weekly reports." },
    ], excerpts);
    const composition = { ...verified.composition, hardEvidenceRatio: 0.4, totalVerifiedQuotes: 5 };
    expect(computeCalibration(prediction, composition, verified.verifiedQuotes)).toMatchObject({
      evidenceSignal: "strong", requiresOverrideJustification: false,
    });
  });
});

describe("decision export", () => {
  const ledger = verifyCitations([candidate], excerpts);
  const analysis: AnalyzeResponse = {
    ...ledger,
    runId: "TEST-RUN", mode: "live", isRecordedReplay: false, createdAt: prediction.lockedAt,
    hypothesis: "Buyers need weekly reports", targetSegment: "Buyers", excerpts, contradictions: [],
    piiRedactionSummary: { redactedCount: 0, categories: [] },
    calibration: computeCalibration(prediction, ledger.composition, ledger.verifiedQuotes),
    devilsAdvocate: {
      competingExplanation: "Existing habits", strongestCounterCase: "No change in workflow",
      challengedAssumptions: [{ id: "A1", assumption: "Frequency implies demand", whyFragile: "Sample size", citedQuoteIds: ["Q1"] }],
      disconfirmingExperiment: { title: "Ask", action: "Interview two buyers", passThreshold: "Two examples", estimatedEffort: "One hour" },
      status: "completed",
    },
    trace: [], usage: { totalLlmCalls: 0, totalInputTokens: 0, totalOutputTokens: 0, estimatedCostUsd: 0 }, warnings: [],
  };
  const ruling: FounderRuling = {
    decision: "proceed_with_rationale", challengedAssumptionIds: ["A1"], falsificationCondition: "Nobody used the exports.",
    rationale: "Pilot with reversible scope.", overrideJustification: "One additional customer interview is scheduled.",
    founderName: "Ada", ruledAt: prediction.lockedAt,
    quoteOverrides: [{ quoteId: "Q1", originalGrade: "commitment", newGrade: "workaround", reason: "Confirmed a manual workaround." }],
  };

  it("locks blank or stale gates and only requires a weak-evidence override when proceeding", () => {
    expect(canUnlockExport(analysis, {})).toMatchObject({ unlocked: false });
    expect(canUnlockExport(analysis, { ...ruling, challengedAssumptionIds: ["old-run"] }).unlocked).toBe(false);
    expect(canUnlockExport(analysis, { ...ruling, founderName: "  " }).unlocked).toBe(false);
    expect(canUnlockExport(analysis, { ...ruling, falsificationCondition: " \n " }).unlocked).toBe(false);
    expect(canUnlockExport(analysis, { ...ruling, decision: "invalid" as FounderRuling["decision"] }).unlocked).toBe(false);
    expect(canUnlockExport(analysis, { ...ruling, rationale: " " }).unlocked).toBe(false);
    const noOverride = { ...ruling, overrideJustification: "" };
    expect(canUnlockExport(analysis, noOverride).unlocked).toBe(false);
    expect(() => renderDecisionBriefMarkdown(analysis, noOverride)).toThrow(/weak evidence/);
    expect(canUnlockExport(analysis, { ...noOverride, decision: "test_next" })).toEqual({ unlocked: true, missingReasons: [] });
  });

  it("writes both the verified model grade and founder override with the decision and signature", () => {
    const markdown = renderDecisionBriefMarkdown(analysis, ruling);
    expect(markdown).toContain("**Ruled by:** Ada");
    expect(markdown).toContain("Model grade: past_behaviour");
    expect(markdown).toContain("Founder override: workaround");
    expect(markdown).toContain("A, line 2");
    expect(markdown).toContain(ruling.overrideJustification);
  });
});
