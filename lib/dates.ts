const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "Wed, 30 Dec 2026, 10:00 to 11:00" in the visitor's own time zone. */
export function formatSlot(start: string, end: string) {
  const [from, to] = [new Date(start), new Date(end)];
  if (isNaN(+from) || isNaN(+to)) return "Time not given";
  return `${day.format(from)}, ${time.format(from)} to ${time.format(to)}`;
}
