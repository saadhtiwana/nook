import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Staff only" };
export const dynamic = "force-static";

export default function ForbiddenPage() {
  return (
    <Notice title="You cannot open this page">
      <p>Booking is for students, and the staff area is for staff. Log in with a different account to continue.</p>
      <Link href="/login" className="button">
        Log in
      </Link>
    </Notice>
  );
}
