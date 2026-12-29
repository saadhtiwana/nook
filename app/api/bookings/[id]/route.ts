import type { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";
import { EVERYONE } from "@/lib/roles";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxy(req, { path: `/bookings/${encodeURIComponent(id)}`, method: "DELETE", roles: EVERYONE, map: () => ({ id }) });
}
