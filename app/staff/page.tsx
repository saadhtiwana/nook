import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StaffBookings } from "@/components/StaffBookings";
import { authOptions } from "@/lib/auth";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "All bookings" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  // Checked again here, so the page stays closed even if middleware is bypassed.
  const session = await getServerSession(authOptions);
  const correlationId = (await headers()).get("x-correlation-id");
  const allowed = session?.user.role === "staff";
  logger.child({ correlationId }).info({ role: session?.user.role, allowed }, "staff role checked on the server");
  if (!allowed) redirect(session ? "/forbidden" : "/login?callbackUrl=/staff");

  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">All bookings</h1>
      <p className="mt-2 text-slate">Confirm new requests, then mark them completed after the visit.</p>
      <StaffBookings />
    </div>
  );
}
