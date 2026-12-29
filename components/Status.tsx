export function Status({ children }: { children: string }) {
  const color = { confirmed: "bg-green-tint text-green", pending: "bg-sky text-navy" }[children] ?? "bg-mist text-slate";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${color}`}>{children}</span>;
}
