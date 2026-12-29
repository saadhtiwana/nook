/** What went wrong, shown next to the control that caused it. */
export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex gap-2.5 text-[0.9375rem] font-medium text-red">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="M10 5.5v5.5M10 14v.01" className="stroke-white" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
