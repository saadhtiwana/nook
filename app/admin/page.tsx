import type { Metadata } from "next";
import { AdminPanel } from "@/components/AdminPanel";
import { requireRole } from "@/lib/guard";

export const metadata: Metadata = { title: "Manage" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireRole(["admin"], "/admin");
  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">Manage</h1>
      <p className="mt-2 text-slate">Add and change rooms, and choose who is a student, teacher or admin.</p>
      <AdminPanel />
    </div>
  );
}
