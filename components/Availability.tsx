export function Availability({ available }: { available: boolean | null }) {
  const label = available === null ? "Book by time slot" : available ? "Available" : "Unavailable";
  return <span className={`text-[0.9375rem] font-medium ${available === false ? "text-slate" : "text-green"}`}>{label}</span>;
}
