import "server-only";
import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { apiFetch } from "./api";
import { logger } from "./logger";
import { toErrorMessage } from "./normalize";

type ProxyOptions = {
  path: string;
  method?: string;
  body?: unknown;
  requireRole?: "student" | "staff";
  map: (body: unknown) => unknown;
};

/** Forwards a request to the API with the caller's token. API error statuses and messages pass through. */
export async function proxy(req: NextRequest, options: ProxyOptions) {
  const { path, method = "GET", body, requireRole, map } = options;
  const correlationId = req.headers.get("x-correlation-id");
  const log = logger.child({ correlationId });

  const session = requireRole ? await getToken({ req }) : null;
  if (requireRole && !session) {
    log.warn({ path }, "rejected: not logged in");
    return NextResponse.json({ message: "Log in to continue." }, { status: 401 });
  }
  if (requireRole && session?.role !== requireRole) {
    log.warn({ path, role: session?.role }, "rejected: wrong role");
    return NextResponse.json({ message: `Only ${requireRole} accounts can do this.` }, { status: 403 });
  }

  const startedAt = Date.now();
  try {
    const res = await apiFetch(path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      token: session?.accessToken,
      correlationId,
      cache: "no-store",
    });
    const payload: unknown = await res.json().catch(() => null);
    log.info({ method, path, status: res.status, durationMs: Date.now() - startedAt }, "api responded");
    return NextResponse.json(
      res.ok ? map(payload) : { message: toErrorMessage(payload, `The booking service returned an error (${res.status}).`) },
      { status: res.status },
    );
  } catch (err) {
    log.error({ err, method, path, durationMs: Date.now() - startedAt }, "api unreachable");
    return NextResponse.json({ message: "The booking service is not responding. Try again in a moment." }, { status: 502 });
  }
}
