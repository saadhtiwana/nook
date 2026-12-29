import type { NextRequest } from "next/server";
import { proxy } from "@/lib/proxy";

export async function POST(req: NextRequest) {
  const input = await req.json().catch(() => null);
  return proxy(req, {
    path: "/auth/register",
    method: "POST",
    body: { username: input?.username, password: input?.password },
    // The API also returns an access token. It is dropped here, and the normal login follows.
    map: () => ({ ok: true }),
  });
}
