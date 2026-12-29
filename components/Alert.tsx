/** A result or an error, shown next to the control that caused it. */
export function Alert({ tone, children }: { tone: "good" | "bad"; children: React.ReactNode }) {
  const good = tone === "good";
  return (
    <div role={good ? "status" : "alert"} className={`flex gap-3 rounded-lg p-4 text-[0.9375rem] ${good ? "bg-green-tint text-green" : "bg-red-tint text-red"}`}>
      <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="10" r="8" />
        <path d={good ? "m6.5 10.5 2.5 2.5 4.5-5" : "M10 6v4.5M10 13.5v.01"} />
      </svg>
      <div className="min-w-0 font-medium">{children}</div>
    </div>
  );
}
