import { RowsSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">Manage</h1>
      <p className="mt-2 text-slate">Add and change rooms, and choose who is a student, teacher or admin.</p>
      <div className="mt-8 space-y-6">
        <div className="skeleton h-11 max-w-xs" />
        <RowsSkeleton rows={6} />
      </div>
    </div>
  );
}
