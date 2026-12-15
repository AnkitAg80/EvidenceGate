// ============================================================================
// FROZEN SHARED CONTRACT — Evidence Gate (HETIC 2026)
// Owned by Orchestrator (t2w). Do NOT break or rename exported interfaces.
// ============================================================================

export type EvidenceGrade =
  | "past_behaviour" // Hard evidence: concrete action interviewee actually took
  | "workaround"     // Hard evidence: painful hack / manual process currently used
  | "commitment"     // Hard evidence: real money, LOI, time, or pilot commitment
  | "opinion"        // Soft noise: belief/preference with no demonstrated action
  | "compliment"     // Soft noise: polite praise ("love the idea!", "super cool!")
  | "hypothetical";  // Soft noise: speculative future ("I would totally pay...")

export const HARD_EVIDENCE_GRADES: readonly EvidenceGrade[] = [
  "past_behaviour",
  "workaround",
  "commitment",
] as const;

export const SOFT_NOISE_GRADES: readonly EvidenceGrade[] = [
  "opinion",
  "compliment",
  "hypothetical",
] as const;

export type EvidenceStance = "supports" | "contradicts" | "neutral";

export type PreCommitmentPrediction =
  | "survived"
  | "inconclusive"
  | "invalidated";

export type FounderDecision =
  | "test_next"
  | "proceed_with_rationale"
  | "park";

export type RunMode = "live" | "replay";

export interface InterviewExcerpt {
  id: string;              // e.g. "INT-01"
  participantId: string;   // e.g. "P1" (duplicate speakers share same participantId!)
  participantLabel: string;// e.g. "P1 · Clinic Operations Manager (Synthetic)"
  role: string;            // e.g. "Clinic Manager"
  companySize?: string;    // e.g. "8 staff"
  text: string;            // Plain text (line-numbered by \n in UI & verifier)
}

export interface FounderPreCommitment {
  prediction: PreCommitmentPrediction;
  confidence: number;      // 0..100 integer locked BEFORE results render
  lockedAt: string;        // ISO timestamp
}

export interface AnalyzeRequest {
  hypothesis: string;
  targetSegment: string;
  whatWouldProveMeWrong?: string;
  excerpts: InterviewExcerpt[];
  preCommitment: FounderPreCommitment;
  mode?: RunMode;          // "live" hits Groq/OpenRouter; "replay" returns bundled replay
  fixtureId?: string;      // Optional ID of bundled synthetic pack
  simulateHallucination?: boolean; // Optional demo switch to inject 1 synthetic fabricated quote for the red dropped-quote verifier demo
}

export interface RawCandidateQuote {
  id: string;
  excerptId: string;
  participantId: string;
  quote: string;           // Must exact/normalized substring-match excerpt text
  lineNumber?: number;     // 1-based line number inside excerpt
  grade: EvidenceGrade;
  stance: EvidenceStance;
  reason: string;
}

export interface VerifiedQuote extends RawCandidateQuote {
  verified: true;
  lineNumber: number;      // Deterministically computed 1-based line number
  startOffset: number;     // Character start offset in excerpt.text
  endOffset: number;       // Character end offset in excerpt.text
  isHardEvidence: boolean; // True iff grade in HARD_EVIDENCE_GRADES
  founderOverrideGrade?: EvidenceGrade;
  founderOverrideReason?: string;
  founderDismissed?: boolean;
}

export interface DroppedQuote {
  id: string;
  excerptId: string;
  participantId: string;
  claimedQuote: string;
  claimedGrade: EvidenceGrade;
  dropReason: string;      // e.g. "Exact substring not found in INT-03"
}

export interface SampleComposition {
  totalExcerpts: number;
  uniqueParticipants: number;
  duplicateParticipantsDetected: Array<{
    participantId: string;
    participantLabel: string;
    excerptCount: number;
    quoteCount: number;
  }>;
  totalVerifiedQuotes: number;
  hardEvidenceCount: number;
  softNoiseCount: number;
  hardEvidenceRatio: number; // 0..1
  complimentCount: number;
  hypotheticalCount: number;
  contradictionCount: number;
  supportingUniqueParticipants: number;
  hardSupportingUniqueParticipants: number;
  droppedQuoteCount: number;
}

export interface ContradictionPair {
  id: string;
  topic: string;
  quoteIdA: string;
  quoteIdB: string;
  summary: string;
}

export interface DevilsAdvocateOutput {
  competingExplanation: string;
  strongestCounterCase: string;
  challengedAssumptions: Array<{
    id: string;
    assumption: string;
    whyFragile: string;
    citedQuoteIds: string[];
  }>;
  disconfirmingExperiment: {
    title: string;
    action: string;
    passThreshold: string;
    estimatedEffort: string; // e.g. "2 hours, $0"
  };
  status: "completed" | "fallback_used" | "skipped_rate_limit";
  note?: string;
}

export interface CalibrationAssessment {
  lockedPrediction: PreCommitmentPrediction;
  lockedConfidence: number; // 0..100
  evidenceSignal: "strong" | "weak" | "contradicted" | "insufficient";
  calibrationHeadline: string; // e.g. "You locked 82% confidence — 6 of 8 supporting quotes are polite compliments from 2 speakers."
  warnings: string[];
  requiresOverrideJustification: boolean; // True if founder tries to "proceed_with_rationale" when hardEvidenceRatio < 0.4 or hardSupportingUniqueParticipants < 2
}

export interface PipelineStepTrace {
  step: "pii_redact" | "extract_and_grade" | "verify_citations" | "count_participants" | "devils_advocate";
  label: string;
  status: "ok" | "fallback" | "skipped" | "deterministic";
  provider: "deterministic" | "groq-free" | "openrouter-free" | "fixture-replay";
  modelId: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  note?: string;
}

export interface AnalyzeResponse {
  runId: string;
  mode: RunMode;
  isRecordedReplay: boolean;
  createdAt: string;
  hypothesis: string;
  targetSegment: string;
  piiRedactionSummary: {
    redactedCount: number;
    categories: string[];
  };
  excerpts: InterviewExcerpt[]; // Redacted excerpts used for verification & line highlighting
  verifiedQuotes: VerifiedQuote[];
  droppedQuotes: DroppedQuote[];
  contradictions: ContradictionPair[];
  composition: SampleComposition;
  devilsAdvocate: DevilsAdvocateOutput;
  calibration: CalibrationAssessment;
  trace: PipelineStepTrace[];
  usage: {
    totalLlmCalls: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    estimatedCostUsd: 0;
  };
  warnings: string[];
}

export interface FounderRuling {
  decision: FounderDecision;
  challengedAssumptionIds: string[]; // Must have length >= 1
  falsificationCondition: string;    // Required: what evidence would change founder's mind
  rationale: string;                 // Required when decision === "proceed_with_rationale" or overriding weak evidence
  overrideJustification?: string;    // Required if calibration.requiresOverrideJustification && decision === "proceed_with_rationale"
  founderName: string;               // Visible signature line ("Ruled by [name]")
  ruledAt: string;                   // ISO timestamp
  quoteOverrides: Array<{
    quoteId: string;
    originalGrade: EvidenceGrade;
    newGrade: EvidenceGrade;
    reason: string;
  }>;
}

export interface FixturePack {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  hypothesis: string;
  targetSegment: string;
  whatWouldProveMeWrong: string;
  excerpts: InterviewExcerpt[];
  /** Hidden in UI during run; documented for judge transparency & benchmark */
  plantedSignalsSummary: string;
}
