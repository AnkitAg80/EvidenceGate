import type { AnalyzeResponse, FounderDecision, FounderRuling } from "./types";

const decisionLabels: Record<FounderDecision, string> = {
  test_next: "Test next",
  proceed_with_rationale: "Proceed with rationale",
  park: "Park",
};

export function canUnlockExport(analysis: AnalyzeResponse, ruling: Partial<FounderRuling>) {
  const missingReasons: string[] = [];
  if (!ruling.decision || !Object.hasOwn(decisionLabels, ruling.decision)) {
    missingReasons.push("Select a decision.");
  }
  const knownAssumptions = new Set(analysis.devilsAdvocate.challengedAssumptions.map(({ id }) => id));
  if (!ruling.challengedAssumptionIds?.some((id) => knownAssumptions.has(id))) {
    missingReasons.push("Review at least one challenged assumption from this run.");
  }
  if (!ruling.falsificationCondition?.trim()) missingReasons.push("State what evidence would change your mind.");
  if (!ruling.founderName?.trim()) missingReasons.push("Add the founder's name.");
  if (ruling.decision === "proceed_with_rationale") {
    if (!ruling.rationale?.trim()) missingReasons.push("Explain why you are proceeding.");
    if (analysis.calibration.requiresOverrideJustification && !ruling.overrideJustification?.trim()) {
      missingReasons.push("Justify proceeding despite weak evidence.");
    }
  }
  return { unlocked: missingReasons.length === 0, missingReasons };
}

function inline(value: string): string {
  return value.replace(/\s+/g, " ").trim().replace(/[\\`*_{}\[\]<>#!|]/g, "\\$&");
}

export function renderDecisionBriefMarkdown(analysis: AnalyzeResponse, ruling: FounderRuling): string {
  const gate = canUnlockExport(analysis, ruling);
  if (!gate.unlocked) throw new Error(gate.missingReasons.join(" "));

  const overrides = new Map(ruling.quoteOverrides.map((override) => [override.quoteId, override]));
  const reviewed = new Set(ruling.challengedAssumptionIds);
  const lines = [
    "# Evidence Gate decision brief",
    "",
    `- **Run:** ${inline(analysis.runId)} · ${analysis.isRecordedReplay ? "Recorded fixture replay" : "Live workflow"}`,
    `- **Hypothesis:** ${inline(analysis.hypothesis)}`,
    `- **Target segment:** ${inline(analysis.targetSegment)}`,
    `- **Decision:** ${decisionLabels[ruling.decision]}`,
    `- **Ruled by:** ${inline(ruling.founderName)} · ${inline(ruling.ruledAt)}`,
    "",
    "## Founder judgment",
    "",
    `- **What would change my mind:** ${inline(ruling.falsificationCondition)}`,
    ...(ruling.rationale.trim() ? [`- **Rationale:** ${inline(ruling.rationale)}`] : []),
    ...(ruling.overrideJustification?.trim() ? [`- **Override justification:** ${inline(ruling.overrideJustification)}`] : []),
    ...analysis.devilsAdvocate.challengedAssumptions.filter(({ id }) => reviewed.has(id))
      .map(({ assumption, whyFragile }) => `- **Reviewed assumption:** ${inline(assumption)} — ${inline(whyFragile)}`),
    "",
    "## Evidence and calibration",
    "",
    `- **Locked prediction:** ${analysis.calibration.lockedPrediction} (${analysis.calibration.lockedConfidence}%)`,
    `- **Verified evidence signal:** ${analysis.calibration.evidenceSignal}`,
    `- **Sample:** ${analysis.composition.uniqueParticipants} distinct participants across ${analysis.composition.totalExcerpts} excerpts`,
    `- **Dropped citations:** ${analysis.droppedQuotes.length}`,
    ...analysis.calibration.warnings.map((warning) => `- ${inline(warning)}`),
    "",
    "### Verified quotes",
    "",
  ];
  if (!analysis.verifiedQuotes.length) lines.push("No verified quotes.");
  for (const quote of analysis.verifiedQuotes) {
    lines.push(`- **${inline(quote.excerptId)}, line ${quote.lineNumber}** (${inline(quote.participantId)}): “${inline(quote.quote)}”`);
    lines.push(`  - Model grade: ${quote.grade} · ${quote.stance} · ${inline(quote.reason)}`);
    const override = overrides.get(quote.id);
    const newGrade = override?.newGrade ?? quote.founderOverrideGrade;
    if (newGrade) {
      lines.push(`  - Founder override: ${newGrade} · ${inline(override?.reason ?? quote.founderOverrideReason ?? "")}`);
    }
    if (quote.founderDismissed) lines.push("  - Dismissed by the founder.");
  }
  const { competingExplanation, strongestCounterCase, disconfirmingExperiment } = analysis.devilsAdvocate;
  lines.push(
    "",
    "## Counter-case and next experiment",
    "",
    `- **Competing explanation:** ${inline(competingExplanation)}`,
    `- **Strongest counter-case:** ${inline(strongestCounterCase)}`,
    `- **Experiment:** ${inline(disconfirmingExperiment.title)} — ${inline(disconfirmingExperiment.action)}`,
    `- **Threshold:** ${inline(disconfirmingExperiment.passThreshold)}`,
    `- **Effort:** ${inline(disconfirmingExperiment.estimatedEffort)}`,
    "",
  );
  return lines.join("\n");
}
