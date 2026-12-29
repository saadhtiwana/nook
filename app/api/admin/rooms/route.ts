import type { NextRequest } from "next/server";
import { toApiRoom, toRoom } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export async function POST(req: NextRequest) {
  const input: unknown = await req.json().catch(() => null);
  return proxy(req, { path: "/resources", method: "POST", body: toApiRoom(input), roles: ["admin"], map: toRoom });
}
