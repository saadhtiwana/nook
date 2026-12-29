export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rise page flex max-w-lg flex-1 flex-col items-center justify-center text-center">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      <div className="mt-3 space-y-7 text-slate">{children}</div>
    </div>
  );
}
