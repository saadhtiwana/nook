import type { NextRequest } from "next/server";
import { toBookings } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export function GET(req: NextRequest) {
  return proxy(req, { path: "/bookings", roles: ["staff"], map: toBookings });
}
