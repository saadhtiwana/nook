import type { Metadata } from "next";
import { StaffBookings } from "@/components/StaffBookings";
import { requireRole } from "@/lib/guard";
import { TEAM } from "@/lib/roles";

export const metadata: Metadata = { title: "All bookings" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  await requireRole(TEAM, "/staff");
  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">All bookings</h1>
      <p className="mt-2 text-slate">Confirm new requests, then mark them completed after the visit.</p>
      <StaffBookings />
    </div>
  );
}
