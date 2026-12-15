import { analyzeEvidence, analyzeRequestSchema, ReplayUnavailableError } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request must be valid JSON.", code: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return Response.json({
      error: `Invalid request at ${issue.path.join(".") || "body"}: ${issue.message}`,
      code: "INVALID_REQUEST",
    }, { status: 400 });
  }
  try {
    return Response.json(await analyzeEvidence(parsed.data), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ReplayUnavailableError) {
      return Response.json({ error: error.message, code: "REPLAY_UNAVAILABLE" }, { status: 400 });
    }
    return Response.json({ error: "Unable to complete the analysis.", code: "ANALYSIS_FAILED" }, { status: 500 });
  }
}
