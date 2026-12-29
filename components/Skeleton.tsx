/** Grey shapes where the rows of a list are about to appear. */
export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" className="divide-y divide-rule rounded-2xl border border-rule">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4 md:px-5">
          <div className="skeleton size-14" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-3.5 w-44 max-w-full" />
          </div>
          <div className="skeleton h-9 w-24 max-sm:hidden" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton() {
  return (
    <div role="status" className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
      <span className="sr-only">Loading rooms</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i}>
          <div className="skeleton aspect-[5/4] rounded-2xl" />
          <div className="skeleton mt-4 h-5 w-20" />
          <div className="skeleton mt-2.5 h-4 w-40 max-w-full" />
        </div>
      ))}
    </div>
  );
}
