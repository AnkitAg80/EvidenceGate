import { models, runtimeProviders } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json({
    status: "ok",
    runtimeProviders: runtimeProviders(),
    replayAvailable: true,
    models,
  }, { headers: { "Cache-Control": "no-store" } });
}
