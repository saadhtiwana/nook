import type { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxy(req, { path: `/bookings/${encodeURIComponent(id)}`, method: "DELETE", roles: ["student", "staff"], map: () => ({ id }) });
}
