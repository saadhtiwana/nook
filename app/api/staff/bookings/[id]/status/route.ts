import type { NextRequest } from "next/server";
import { toBooking } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";
import { TEAM } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await req.json().catch(() => null);
  return proxy(req, {
    path: `/bookings/${encodeURIComponent(id)}/status`,
    method: "PATCH",
    body: { status: input?.status },
    // Middleware does not cover /api/staff, so this server-side check is what guards it.
    roles: TEAM,
    map: toBooking,
  });
}
