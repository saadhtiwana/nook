import { RowsSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="page">
      <h1 className="text-3xl sm:text-4xl">All bookings</h1>
      <p className="mt-2 text-slate">Confirm new requests, then mark them completed after the visit.</p>
      <div className="mt-8 space-y-8">
        <div className="skeleton h-11 max-w-sm" />
        <RowsSkeleton />
      </div>
    </div>
  );
}
