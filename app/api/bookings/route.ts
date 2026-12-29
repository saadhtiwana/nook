import type { NextRequest } from "next/server";
import { toApiBooking, toBooking, toBookings } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export function GET(req: NextRequest) {
  return proxy(req, { path: "/bookings/mine", requireRole: "student", map: toBookings });
}

export async function POST(req: NextRequest) {
  const input: unknown = await req.json().catch(() => null);
  return proxy(req, {
    path: "/bookings",
    method: "POST",
    body: toApiBooking(input),
    requireRole: "student",
    map: toBooking,
  });
}
