import { calendarHref } from "@/lib/calendar";

test("calendarHref writes the booking as a calendar event", () => {
  const booking = { id: "7", roomId: "6", roomName: "B 204", username: "", start: "2026-12-30T11:00:00.000Z", end: "2026-12-30T12:00:00.000Z", status: "pending" };
  const lines = decodeURIComponent(calendarHref(booking, "Block B, first floor")).split("\r\n");
  expect(lines).toEqual(expect.arrayContaining(["DTSTART:20261230T110000Z", "DTEND:20261230T120000Z", "LOCATION:B 204\\, Block B\\, first floor"]));
});
