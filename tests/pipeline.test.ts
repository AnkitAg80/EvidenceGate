import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/analyze/route";
import { GET } from "../src/app/api/health/route";
import { analyzeEvidence, assertFreeOpenRouterModel, models } from "../src/lib/llm";
import type { AnalyzeRequest } from "../src/lib/types";

function request(fixtureId?: string): AnalyzeRequest {
  return {
    hypothesis: "Buyers need weekly exports",
    targetSegment: "Customers",
    mode: "live",
    fixtureId,
    preCommitment: { prediction: "survived", confidence: 77, lockedAt: "2026-12-15T00:00:00.000Z" },
    excerpts: [{
      id: "E1", participantId: "P1", participantLabel: "Buyer", role: "Buyer",
      text: "alice@example.com said hello.\nWe export a spreadsheet on Fridays.\nPRIVATE_NOT_A_QUOTE",
    }],
  };
}

const extracted = {
  quotes: [
    { id: "Q1", excerptId: "E1", participantId: "P1", quote: "We export a spreadsheet on Fridays.", grade: "workaround", stance: "supports", reason: "Recurring action." },
    { id: "FAKE", excerptId: "E1", participantId: "P1", quote: "We paid for a special plan.", grade: "commitment", stance: "supports", reason: "Unsupported." },
  ],
  contradictions: [{ id: "C1", topic: "plan", quoteIdA: "FAKE", quoteIdB: "Q1", summary: "Uses a dropped quote." }],
};
const critique = {
  competingExplanation: "The spreadsheet is easy enough.",
  strongestCounterCase: "Frequency does not establish willingness to pay.",
  challengedAssumptions: [
    { id: "A1", assumption: "Time cost is significant", whyFragile: "No duration recorded.", citedQuoteIds: ["Q1", "Q1"] },
    { id: "BAD", assumption: "Payment", whyFragile: "No payment", citedQuoteIds: ["FAKE"] },
  ],
  disconfirmingExperiment: { title: "Observe an export", action: "Time two tasks", passThreshold: "Both take under 2 minutes", estimatedEffort: "1 hour" },
};

function completion(content: unknown) {
  return Response.json({
    choices: [{ message: { content: JSON.stringify(content) } }],
    usage: { prompt_tokens: 100, completion_tokens: 40 },
  });
}

const providerFetch = vi.fn<typeof fetch>();
beforeEach(() => {
  providerFetch.mockReset();
  vi.stubGlobal("fetch", providerFetch);
  vi.stubEnv("GROQ_API_KEY", "test-groq");
  vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("free model routing", () => {
  it("rejects a paid ID and an unpinned free model", () => {
    expect(() => assertFreeOpenRouterModel(models.fallback)).not.toThrow();
    expect(() => assertFreeOpenRouterModel("google/gemma-4-31b-it")).toThrow(/:free/);
    expect(() => assertFreeOpenRouterModel("other/provider:free")).toThrow(/:free/);
    expect(() => assertFreeOpenRouterModel(`${models.fallback} `)).toThrow(/:free/);
  });

  it("sends redacted text to strict extraction and only verified spans plus the hypothesis to the critic", async () => {
    providerFetch.mockResolvedValueOnce(completion(extracted)).mockResolvedValueOnce(completion(critique));
    const result = await analyzeEvidence({ ...request(), simulateHallucination: true });
    expect(providerFetch).toHaveBeenCalledTimes(2);
    const extractor = JSON.parse(String(providerFetch.mock.calls[0][1]?.body));
    const critic = JSON.parse(String(providerFetch.mock.calls[1][1]?.body));
    expect(extractor).toMatchObject({ model: models.extractor, response_format: { type: "json_schema", json_schema: { strict: true } } });
    expect(extractor.max_completion_tokens).toBe(2600);
    for (const [, options] of providerFetch.mock.calls) {
      expect(options?.redirect).toBe("error");
      expect(options?.signal).toBeInstanceOf(AbortSignal);
      expect(JSON.parse(String(options?.body))).not.toHaveProperty("tools");
    }
    expect(extractor.messages[1].content).toContain("[EMAIL]");
    expect(extractor.messages[1].content).not.toContain("alice@example.com");
    expect(critic.model).toBe(models.critic);
    expect(critic.max_completion_tokens).toBe(1800);
    expect(JSON.parse(critic.messages[1].content)).toEqual({
      hypothesis: request().hypothesis,
      quotes: [{ id: "Q1", quote: "We export a spreadsheet on Fridays." }],
    });
    expect(result.droppedQuotes.map(({ id }) => id)).toEqual(["FAKE", "simulated-hallucination"]);
    expect(result.contradictions).toEqual([]);
    expect(result.devilsAdvocate.challengedAssumptions).toEqual([{ ...critique.challengedAssumptions[0], citedQuoteIds: ["Q1"] }]);
    expect(result.usage).toEqual({ totalLlmCalls: 2, totalInputTokens: 200, totalOutputTokens: 80, estimatedCostUsd: 0 });
  });

  it("redacts all founder input fields before inference", async () => {
    providerFetch.mockResolvedValueOnce(completion(extracted)).mockResolvedValueOnce(completion(critique));
    const input = { ...request(), hypothesis: "Contact h@example.com", targetSegment: "Visit https://example.com", whatWouldProveMeWrong: "Call 555-123-4567" };
    const result = await analyzeEvidence(input);
    const sent = JSON.parse(JSON.parse(String(providerFetch.mock.calls[0][1]?.body)).messages[1].content);
    expect(sent).toMatchObject({ hypothesis: "Contact [EMAIL]", targetSegment: "Visit [URL]", whatWouldProveMeWrong: "Call [PHONE]" });
    expect(result.piiRedactionSummary.redactedCount).toBe(4);
  });

  it("bounds long UTF-8 requests and passes only the pinned free model to OpenRouter after a 429", async () => {
    providerFetch.mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(completion(extracted)).mockResolvedValueOnce(completion(critique));
    const input = request();
    input.excerpts[0].text += "界".repeat(8_000);
    const result = await analyzeEvidence(input);
    const sent = JSON.parse(String(providerFetch.mock.calls[0][1]?.body));
    expect(Math.ceil(Buffer.byteLength(JSON.stringify([sent.messages, sent.response_format])) / 3) + 384).toBeLessThanOrEqual(5500);
    const [url, settings] = providerFetch.mock.calls[1];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(JSON.parse(String(settings?.body))).toMatchObject({ model: "google/gemma-4-31b-it:free", response_format: { type: "json_object" } });
    expect(result.trace.find(({ step }) => step === "extract_and_grade")?.provider).toBe("openrouter-free");
    expect(result.warnings.join(" ")).toContain("trimmed");
  });
});

describe("replay and degraded operation", () => {
  it.each(["clinic-auto-reports", "freelance-tax-copilot", "dev-pr-reviewer"])("reads bundled %s replay without inference", async (fixtureId) => {
    const result = await analyzeEvidence({ ...request(fixtureId), mode: "replay", simulateHallucination: true });
    expect(result).toMatchObject({ mode: "replay", isRecordedReplay: true, usage: { totalLlmCalls: 0, totalInputTokens: 0, totalOutputTokens: 0, estimatedCostUsd: 0 }, calibration: { lockedConfidence: 77 } });
    expect(result.trace[0].note).toBeUndefined();
    expect(result.excerpts).toHaveLength(6);
    expect(result.verifiedQuotes.length).toBeGreaterThan(5);
    expect(result.droppedQuotes.some(({ id }) => id.startsWith("simulated-hallucination"))).toBe(true);
    expect(providerFetch).not.toHaveBeenCalled();
  });

  it("uses a recorded fallback when both free extractors return 429", async () => {
    providerFetch.mockImplementation(async () => new Response(null, { status: 429 }));
    const result = await analyzeEvidence(request("clinic-auto-reports"));
    expect(result).toMatchObject({ mode: "replay", isRecordedReplay: true, usage: { totalLlmCalls: 2, estimatedCostUsd: 0 } });
    expect(result.trace[0]).toMatchObject({ provider: "fixture-replay", status: "fallback", note: "2 live free-tier extraction attempts failed to return usable evidence. Loaded recorded replay." });
  });

  it("preserves live evidence and supplies a reviewable assumption when both critics return 429", async () => {
    providerFetch.mockResolvedValueOnce(completion(extracted))
      .mockImplementation(async () => new Response(null, { status: 429 }));
    const result = await analyzeEvidence(request());
    expect(result).toMatchObject({ mode: "live", isRecordedReplay: false, devilsAdvocate: { status: "skipped_rate_limit" } });
    expect(result.verifiedQuotes.map(({ id }) => id)).toEqual(["Q1"]);
    expect(result.devilsAdvocate.challengedAssumptions).toHaveLength(1);
    expect(providerFetch).toHaveBeenCalledTimes(3);
  });

  it("shows a deterministic manual review when a custom live run exhausts both providers", async () => {
    providerFetch.mockImplementation(async () => new Response(null, { status: 429 }));
    const result = await analyzeEvidence(request());
    expect(result).toMatchObject({
      isRecordedReplay: false, verifiedQuotes: [], calibration: { evidenceSignal: "insufficient" },
      devilsAdvocate: { status: "skipped_rate_limit" },
    });
    expect(result.warnings.join(" ")).toContain("manually");
  });

  it("serves a matching fixture automatically when neither key is configured", async () => {
    vi.stubEnv("GROQ_API_KEY", undefined);
    vi.stubEnv("OPENROUTER_API_KEY", "");
    expect(await analyzeEvidence(request("clinic-auto-reports"))).toMatchObject({ isRecordedReplay: true });
    expect(providerFetch).not.toHaveBeenCalled();
  });
});

describe("API routes", () => {
  const post = (body: string) => POST(new Request("http://localhost/api/analyze", { method: "POST", body }));

  it("publishes only provider presence and pinned model IDs", async () => {
    const response = GET();
    expect(await response.json()).toEqual({
      status: "ok", runtimeProviders: { groqConfigured: true, openrouterConfigured: true }, replayAvailable: true, models,
    });
  });

  it("rejects invalid JSON, duplicate excerpt IDs, and unknown explicit fixtures", async () => {
    expect(await (await post("{")).json()).toMatchObject({ code: "INVALID_JSON" });
    const input = request();
    const invalid = await post(JSON.stringify({ ...input, excerpts: [...input.excerpts, ...input.excerpts] }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({ code: "INVALID_REQUEST" });
    const unknown = await post(JSON.stringify({ ...request("unknown"), mode: "replay" }));
    expect(unknown.status).toBe(400);
    expect(await unknown.json()).toMatchObject({ code: "REPLAY_UNAVAILABLE" });
  });

  it("returns a successful recorded replay with no-cache headers", async () => {
    const response = await post(JSON.stringify({ ...request("clinic-auto-reports"), mode: "replay" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toMatchObject({ isRecordedReplay: true });
  });
});
