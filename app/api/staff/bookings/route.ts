import type { NextRequest } from "next/server";
import { toBookings } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";
import { TEAM } from "@/lib/roles";

export function GET(req: NextRequest) {
  return proxy(req, { path: "/bookings", roles: TEAM, map: toBookings });
}
