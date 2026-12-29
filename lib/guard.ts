import "server-only";
import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";
import { logger } from "./logger";
import type { Role } from "./roles";

/** Checks the role again inside a page, so it stays closed even if middleware is bypassed. */
export async function requireRole(roles: Role[], path: string) {
  const session = await getServerSession(authOptions);
  const correlationId = (await headers()).get("x-correlation-id");
  const allowed = session !== null && roles.includes(session.user.role);
  logger.child({ correlationId }).info({ path, role: session?.user.role, allowed }, "role checked on the server");
  if (!allowed) redirect(session ? "/forbidden" : `/login?callbackUrl=${path}`);
}
