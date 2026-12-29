import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Staff only" };
export const dynamic = "force-static";

export default function ForbiddenPage() {
  return (
    <Notice title="You cannot open this page">
      <p>Your account does not have access. Log in with a different one to continue.</p>
      <Link href="/login" className="button">
        Log in
      </Link>
    </Notice>
  );
}
