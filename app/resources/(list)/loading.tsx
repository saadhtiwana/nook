import { CardsSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="page">
      <div className="flex flex-col gap-x-10 gap-y-5 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl sm:text-4xl">Find a room</h1>
        <div className="skeleton h-11 w-full md:max-w-md" />
      </div>
      <CardsSkeleton />
    </div>
  );
}
