import type { Booking } from "./normalize";

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A link to a calendar file that Google, Apple and Outlook calendars can open. */
export function calendarHref(booking: Booking, location: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nook//Study rooms//EN",
    "BEGIN:VEVENT",
    `UID:booking-${booking.id}@nook`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(new Date(booking.start))}`,
    `DTEND:${stamp(new Date(booking.end))}`,
    `SUMMARY:${escape(`Study room ${booking.roomName}`)}`,
    `LOCATION:${escape([booking.roomName, location].filter(Boolean).join(", "))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n") + "\r\n")}`;
}
