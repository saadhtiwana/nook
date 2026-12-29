import { toBooking, toErrorMessage, toRoom, toRoomPage } from "@/lib/normalize";

test("normalize maps the field names an API may use", () => {
  expect(toRoom({ data: { _id: "x1", title: "B 204", building: "Block B", isAvailable: false } })).toMatchObject({
    id: "x1",
    name: "B 204",
    location: "Block B",
    available: false,
    capacity: null,
  });
  expect(toRoom({ id: 1, name: "A" }).available).toBeNull();
  expect(toRoomPage({ data: [{ id: 1 }], meta: { page: 2, limit: 1, total: 3, totalPages: 3 } }).meta.totalPages).toBe(3);
  expect(toBooking({ id: 5, resourceId: 2, startTime: "s", endTime: "e" })).toMatchObject({ id: "5", roomId: "2", start: "s" });
  expect(toBooking({ id: 5, resourceId: { _id: "r", name: "B 204" } })).toMatchObject({ roomId: "r", roomName: "B 204" });
  expect(toErrorMessage({ error: { message: "Overlap" } }, "x")).toBe("Overlap");
  expect(toErrorMessage(null, "fallback")).toBe("fallback");
});
