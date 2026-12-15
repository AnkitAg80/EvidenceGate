import {
  HARD_EVIDENCE_GRADES,
  type CalibrationAssessment,
  type DroppedQuote,
  type FounderPreCommitment,
  type InterviewExcerpt,
  type RawCandidateQuote,
  type SampleComposition,
  type VerifiedQuote,
} from "./types";

const punctuation: Record<string, string> = {
  "‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-",
};

function normalizeSource(source: string) {
  let text = "";
  const offsets: Array<{ start: number; end: number }> = [];
  for (const match of source.matchAll(/\s+|[\s\S]/gu)) {
    const value = match[0];
    const normalized = /^\s/.test(value) ? " " : (punctuation[value] ?? value).toLowerCase();
    text += normalized;
    for (let index = 0; index < normalized.length; index++) {
      offsets.push({ start: match.index, end: match.index + value.length });
    }
  }
  return { text, offsets };
}

export function verifyCitations(candidates: RawCandidateQuote[], excerpts: InterviewExcerpt[]) {
  const sources = new Map(excerpts.map((excerpt) => [excerpt.id, {
    excerpt,
    normalized: normalizeSource(excerpt.text),
  }]));
  const verifiedQuotes: VerifiedQuote[] = [];
  const droppedQuotes: DroppedQuote[] = [];
  const ids = new Set<string>();
  const spans = new Set<string>();

  for (const candidate of candidates) {
    const source = sources.get(candidate.excerptId);
    const needle = candidate.quote.trim();
    const drop = (dropReason: string) => droppedQuotes.push({
      id: candidate.id,
      excerptId: candidate.excerptId,
      participantId: candidate.participantId,
      claimedQuote: candidate.quote,
      claimedGrade: candidate.grade,
      dropReason,
    });
    if (!source || source.excerpt.participantId !== candidate.participantId) {
      drop("The excerpt ID and participant ID do not match a source.");
      continue;
    }
    if (!needle || ids.has(candidate.id)) {
      drop(needle ? "This quote ID is already in use." : "The quote is empty.");
      continue;
    }

    let startOffset = source.excerpt.text.indexOf(needle);
    let endOffset = startOffset + needle.length;
    if (startOffset < 0) {
      const normalizedNeedle = normalizeSource(needle).text;
      const start = source.normalized.text.indexOf(normalizedNeedle);
      if (start < 0) {
        drop(`Exact or normalized substring not found in ${candidate.excerptId}.`);
        continue;
      }
      startOffset = source.normalized.offsets[start].start;
      endOffset = source.normalized.offsets[start + normalizedNeedle.length - 1].end;
    }
    const span = JSON.stringify([candidate.excerptId, startOffset, endOffset]);
    if (spans.has(span)) {
      drop("This source span has already been counted.");
      continue;
    }
    ids.add(candidate.id);
    spans.add(span);
    verifiedQuotes.push({
      ...candidate,
      quote: source.excerpt.text.slice(startOffset, endOffset),
      verified: true,
      startOffset,
      endOffset,
      lineNumber: source.excerpt.text.slice(0, startOffset).split("\n").length,
      isHardEvidence: HARD_EVIDENCE_GRADES.includes(candidate.grade),
    });
  }
  return { verifiedQuotes, droppedQuotes, composition: countParticipants(excerpts, verifiedQuotes, droppedQuotes) };
}

export function countParticipants(
  excerpts: InterviewExcerpt[],
  verifiedQuotes: VerifiedQuote[],
  droppedQuotes: DroppedQuote[],
): SampleComposition {
  const participants = new Map<string, SampleComposition["duplicateParticipantsDetected"][number]>();
  for (const { participantId, participantLabel } of excerpts) {
    const participant = participants.get(participantId);
    if (participant) participant.excerptCount++;
    else participants.set(participantId, { participantId, participantLabel, excerptCount: 1, quoteCount: 0 });
  }

  const supporting = new Set<string>();
  const hardSupporting = new Set<string>();
  let hardEvidenceCount = 0;
  let complimentCount = 0;
  let hypotheticalCount = 0;
  let contradictionCount = 0;
  for (const quote of verifiedQuotes) {
    const participant = participants.get(quote.participantId);
    if (participant) participant.quoteCount++;
    if (quote.isHardEvidence) hardEvidenceCount++;
    if (quote.grade === "compliment") complimentCount++;
    if (quote.grade === "hypothetical") hypotheticalCount++;
    if (quote.stance === "contradicts") contradictionCount++;
    if (quote.stance === "supports") {
      supporting.add(quote.participantId);
      if (quote.isHardEvidence) hardSupporting.add(quote.participantId);
    }
  }

  return {
    totalExcerpts: excerpts.length,
    uniqueParticipants: participants.size,
    duplicateParticipantsDetected: [...participants.values()].filter((participant) => participant.excerptCount > 1),
    totalVerifiedQuotes: verifiedQuotes.length,
    hardEvidenceCount,
    softNoiseCount: verifiedQuotes.length - hardEvidenceCount,
    hardEvidenceRatio: verifiedQuotes.length ? hardEvidenceCount / verifiedQuotes.length : 0,
    complimentCount,
    hypotheticalCount,
    contradictionCount,
    supportingUniqueParticipants: supporting.size,
    hardSupportingUniqueParticipants: hardSupporting.size,
    droppedQuoteCount: droppedQuotes.length,
  };
}

export function computeCalibration(
  preCommitment: FounderPreCommitment,
  composition: SampleComposition,
  verifiedQuotes: VerifiedQuote[],
): CalibrationAssessment {
  const { prediction, confidence } = preCommitment;
  const thinSupport = composition.hardSupportingUniqueParticipants < 2;
  const lowRatio = composition.hardEvidenceRatio < 0.4;
  const hardSupportingCount = verifiedQuotes.filter((quote) => quote.stance === "supports" && quote.isHardEvidence).length;
  const hardContradictingCount = verifiedQuotes.filter((quote) => quote.stance === "contradicts" && quote.isHardEvidence).length;
  const hardCounterEvidence = hardContradictingCount > 0;
  const splitHardEvidence = hardContradictingCount > 0 && hardSupportingCount < hardContradictingCount * 2;
  let evidenceSignal: CalibrationAssessment["evidenceSignal"] = "strong";
  if (!composition.totalVerifiedQuotes) evidenceSignal = "insufficient";
  else if (hardCounterEvidence && hardContradictingCount >= hardSupportingCount) evidenceSignal = "contradicted";
  else if (lowRatio || thinSupport || splitHardEvidence) evidenceSignal = "weak";

  const warnings: string[] = [];
  if (!composition.totalVerifiedQuotes) warnings.push("No verified quotes are available for this hypothesis.");
  if (lowRatio) warnings.push("Fewer than 40% of verified quotes are hard evidence.");
  if (thinSupport) warnings.push("Fewer than two distinct participants provided hard supporting evidence.");
  if (composition.duplicateParticipantsDetected.length) warnings.push("Repeated excerpts from the same participant count as one voice.");
  if (hardCounterEvidence) warnings.push("Review the hard evidence that contradicts your hypothesis.");
  if ((prediction === "survived" && evidenceSignal !== "strong")
    || (prediction === "invalidated" && evidenceSignal === "strong")) {
    warnings.push("The observed evidence differs from your locked prediction.");
  }

  return {
    lockedPrediction: prediction,
    lockedConfidence: confidence,
    evidenceSignal,
    calibrationHeadline: `You locked ${confidence}% confidence. ${composition.hardEvidenceCount} of ${composition.totalVerifiedQuotes} verified quotes are hard evidence, with hard support from ${composition.hardSupportingUniqueParticipants} distinct participant(s).`,
    warnings,
    requiresOverrideJustification: lowRatio || thinSupport,
  };
}
