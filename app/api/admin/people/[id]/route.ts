import type { NextRequest } from "next/server";
import { toPerson } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await req.json().catch(() => null);
  return proxy(req, { path: `/users/${encodeURIComponent(id)}/role`, method: "PATCH", body: { role: input?.role }, roles: ["admin"], map: toPerson });
}
