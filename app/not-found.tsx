import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <Notice title="Page not found">
      <p>Error 404. The link may be old, or the room may have been removed.</p>
      <Link href="/resources" className="button">
        See all rooms
      </Link>
    </Notice>
  );
}
