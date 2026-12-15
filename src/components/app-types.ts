import type { FounderRuling } from "@/lib/types";

export type StageId = "predict" | "evidence" | "calibration" | "ruling";

export const STAGES: Array<{ id: StageId; label: string; index: string }> = [
  { id: "predict", label: "Predict", index: "01" },
  { id: "evidence", label: "Evidence", index: "02" },
  { id: "calibration", label: "Calibration", index: "03" },
  { id: "ruling", label: "Ruling", index: "04" },
];

export type QuoteOverride = FounderRuling["quoteOverrides"][number];

export interface HealthInfo {
  status: string;
  runtimeProviders?: { groqConfigured: boolean; openrouterConfigured: boolean };
  replayAvailable?: boolean;
  models?: { extractor?: string; critic?: string; fallback?: string };
}
