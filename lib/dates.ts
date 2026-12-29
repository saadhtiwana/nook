const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const ahead = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });
const MINUTE = 60_000;

/** "Wed 30 Dec", with the year added when it is not this year. */
function dayLabel(date: Date) {
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year }).format(date);
}

/** "10:00 to 11:00" in the visitor's own time zone. */
export function formatTimes(start: string, end: string) {
  const [from, to] = [new Date(start), new Date(end)];
  return isNaN(+from) || isNaN(+to) ? "Time not given" : `${time.format(from)} to ${time.format(to)}`;
}

/** "Wed 30 Dec, 10:00 to 11:00". */
export function formatSlot(start: string, end: string) {
  const from = new Date(start);
  return isNaN(+from) ? "Time not given" : `${dayLabel(from)}, ${formatTimes(start, end)}`;
}

/** "Today, Tue 29 Dec", "Tomorrow, Wed 30 Dec", or only the date. */
export function formatDay(start: string) {
  const date = new Date(start);
  if (isNaN(+date)) return "Date not given";
  const near = ["Today", "Tomorrow"].find((_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i);
    return toDateValue(day) === toDateValue(date);
  });
  return [near, dayLabel(date)].filter(Boolean).join(", ");
}

/** "Starts in 20 hours", or "Happening now". */
export function timeUntil(start: string, end: string) {
  const minutes = Math.ceil((+new Date(start) - Date.now()) / MINUTE);
  if (minutes <= 0) return +new Date(end) > Date.now() ? "Happening now" : "Finished";
  if (minutes < 60) return `Starts ${ahead.format(minutes, "minute")}`;
  if (minutes < 48 * 60) return `Starts ${ahead.format(Math.round(minutes / 60), "hour")}`;
  return `Starts ${ahead.format(Math.round(minutes / 1440), "day")}`;
}

/** yyyy-mm-dd in the visitor's own time zone, which toISOString does not give. */
export function toDateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
