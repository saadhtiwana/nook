import { NextResponse, type NextRequest } from "next/server";
import { apiFetch } from "@/lib/api";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const correlationId = req.headers.get("x-correlation-id");
  const log = logger.child({ correlationId });
  const startedAt = Date.now();

  let up = false;
  try {
    const res = await apiFetch("/resources?limit=1", { correlationId, cache: "no-store" });
    up = res.ok;
  } catch (err) {
    log.error({ err }, "health check could not reach the api");
  }

  const status = up ? 200 : 503;
  log.info({ status, api: up ? "up" : "down", durationMs: Date.now() - startedAt }, "health checked");
  return NextResponse.json(
    {
      status: up ? "ok" : "degraded",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      dependencies: { api: up ? "up" : "down" },
    },
    { status, headers: { "cache-control": "no-store" } },
  );
}
