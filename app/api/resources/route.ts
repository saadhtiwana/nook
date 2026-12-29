import type { NextRequest } from "next/server";
import { toRoomPage } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export function GET(req: NextRequest) {
  const query = new URLSearchParams();
  for (const key of ["page", "limit", "q"]) {
    const value = req.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }
  return proxy(req, { path: `/resources?${query}`, map: toRoomPage });
}
