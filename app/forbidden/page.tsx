import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Staff only" };
export const dynamic = "force-static";

export default function ForbiddenPage() {
  return (
    <Notice title="Staff only">
      <p>Your account cannot open this page. Log in with a staff account to continue.</p>
      <Link href="/login" className="button">
        Log in
      </Link>
    </Notice>
  );
}
