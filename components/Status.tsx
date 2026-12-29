const colors: Record<string, string> = { confirmed: "text-green", pending: "text-blue" };

export function Status({ children }: { children: string }) {
  return <span className={`inline-block text-sm font-semibold whitespace-nowrap first-letter:uppercase ${colors[children] ?? "text-slate"}`}>{children}</span>;
}
