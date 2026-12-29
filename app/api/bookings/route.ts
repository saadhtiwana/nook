import type { NextRequest } from "next/server";
import { toApiBooking, toBooking, toBookings } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";
import { EVERYONE } from "@/lib/roles";

export function GET(req: NextRequest) {
  return proxy(req, { path: "/bookings/mine", roles: EVERYONE, map: toBookings });
}

export async function POST(req: NextRequest) {
  const input: unknown = await req.json().catch(() => null);
  return proxy(req, {
    path: "/bookings",
    method: "POST",
    body: toApiBooking(input),
    roles: EVERYONE,
    map: toBooking,
  });
}
