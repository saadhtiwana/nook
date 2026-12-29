import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/Dashboard";

export const metadata: Metadata = { title: "Bookings" };

export default function DashboardPage() {
  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">Bookings</h1>
      <Suspense>
        <Dashboard />
      </Suspense>
    </div>
  );
}
