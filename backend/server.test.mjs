import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { start } from "./server.mjs";

let server, base;
before(async () => {
  server = await start(0);
  base = `http://localhost:${server.address().port}/api/v1`;
});
after(() => server.close());

async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { ...(await res.json()), status: res.status };
}
const login = async (username, password = "pass1234") => (await call("POST", "/auth/login", { body: { username, password } })).accessToken;
const at = (hour) => new Date(Date.UTC(2100, 0, 1, hour)).toISOString();
const slot = (from, to, resourceId = "6") => ({ resourceId, startTime: at(from), endTime: at(to) });

test("sign up creates a student who can log in, and refuses bad or taken details", async () => {
  const body = { username: "New.Student", password: "longenough", role: "staff" };
  const created = await call("POST", "/auth/register", { body });
  assert.equal(created.status, 201);
  assert.equal(created.user.role, "student");
  assert.equal((await call("POST", "/auth/login", { body })).status, 200);
  assert.equal((await call("POST", "/auth/register", { body })).status, 409);
  assert.equal((await call("POST", "/auth/register", { body: { username: "ok.name", password: "short" } })).status, 422);
  assert.equal((await call("POST", "/auth/login", { body: { ...body, password: "wrong" } })).status, 401);
});

test("rooms can be searched, paged and opened", async () => {
  const list = await call("GET", "/resources?q=library&limit=2&page=2");
  assert.deepEqual(list.meta, { page: 2, limit: 2, total: 3, totalPages: 2 });
  assert.equal(list.data[0].name, "Library 5");
  assert.equal((await call("GET", "/resources/6")).name, "B 204");
  for (const id of ["999", "abc", "1;drop"]) assert.equal((await call("GET", `/resources/${encodeURIComponent(id)}`)).status, 404);
});

test("only one of many bookings for the same slot succeeds", async () => {
  const token = await login("student1");
  const tries = await Promise.all(Array.from({ length: 10 }, () => call("POST", "/bookings", { token, body: slot(10, 12) })));
  assert.equal(tries.filter(({ status }) => status === 201).length, 1);
  assert.equal(tries.filter(({ status }) => status === 409).length, 9);
  assert.equal((await call("POST", "/bookings", { token, body: slot(11, 13) })).message, "Time slot overlaps with an existing booking");
  assert.equal((await call("POST", "/bookings", { token, body: slot(12, 13) })).status, 201, "back to back is allowed");
  assert.equal((await call("GET", "/bookings/mine", { token })).data.length, 2);
});

test("invalid bookings are refused", async () => {
  const token = await login("student1");
  const past = { resourceId: "6", startTime: "2020-01-01T10:00:00Z", endTime: "2020-01-01T11:00:00Z" };
  for (const body of [{}, slot(12, 10), slot(1, 9), slot(10, 11, "999"), slot(10, 11, "3"), past]) {
    assert.equal((await call("POST", "/bookings", { token, body })).status, 422, JSON.stringify(body));
  }
});

test("roles are enforced and status only moves forward", async () => {
  const [student, staff] = await Promise.all([login("student1"), login("staff1")]);
  const { id } = await call("POST", "/bookings", { token: student, body: slot(15, 16) });
  const move = (status, token = staff) => call("PATCH", `/bookings/${id}/status`, { token, body: { status } });
  assert.equal((await move("confirmed", student)).status, 403);
  assert.equal((await move("confirmed", "forged.token.here")).status, 401);
  assert.equal((await call("GET", "/bookings", { token: student })).status, 403);
  assert.equal((await call("POST", "/bookings", { token: staff, body: slot(17, 18) })).status, 403);
  assert.equal((await call("GET", "/bookings/mine", { token: staff })).status, 403);
  const admin = await login("admin", "admin123");
  assert.equal((await call("POST", "/bookings", { token: admin, body: slot(17, 18) })).status, 403);
  assert.equal((await call("GET", "/bookings", { token: admin })).status, 403);
  assert.equal((await move("confirmed", admin)).status, 403);
  assert.equal((await call("DELETE", `/bookings/${id}`, { token: admin })).status, 403);
  assert.equal((await move("confirmed")).status, 200);
  assert.equal((await move("pending")).status, 409);
  assert.equal((await move("confirmed")).message, "This booking is already confirmed");
  assert.equal((await move("done")).status, 422);
  assert.equal((await call("GET", "/bookings", { token: staff })).data.find((b) => b.id === id).username, "student1");
});

test("a student can cancel only their own booking, staff can cancel any, and the slot opens again", async () => {
  const [token, staff] = await Promise.all([login("student1"), login("staff1")]);
  const other = (await call("POST", "/auth/register", { body: { username: "other", password: "longenough" } })).accessToken;
  const { id } = await call("POST", "/bookings", { token, body: slot(19, 20) });
  const cancel = (as, target = id) => call("DELETE", `/bookings/${target}`, { token: as });
  assert.equal((await cancel(other)).status, 404);
  assert.equal((await cancel()).status, 401);
  assert.equal((await cancel(token)).status, 200);
  assert.equal((await cancel(token)).status, 404);
  assert.equal((await cancel(token, "abc")).status, 404);
  const again = await call("POST", "/bookings", { token: other, body: slot(19, 20) });
  assert.equal(again.status, 201);
  await call("PATCH", `/bookings/${again.id}/status`, { token: staff, body: { status: "completed" } });
  assert.equal((await cancel(other, again.id)).status, 409);
});

test("staff can cancel a student's booking", async () => {
  const [token, staff] = await Promise.all([login("student1"), login("staff1")]);
  const { id } = await call("POST", "/bookings", { token, body: slot(21, 22) });
  assert.equal((await call("DELETE", `/bookings/${id}`, { token: staff })).status, 200);
});

test("only an admin manages rooms, and a room with bookings can be closed but not deleted", async () => {
  const [student, staff, admin] = await Promise.all([login("student1"), login("staff1"), login("admin", "admin123")]);
  const room = { name: "D 001", location: "Block D", capacity: 4 };
  for (const token of [student, staff]) {
    assert.equal((await call("POST", "/resources", { token, body: room })).status, 403);
    assert.equal((await call("PATCH", "/resources/1", { token, body: { name: "Mine" } })).status, 403);
    assert.equal((await call("DELETE", "/resources/1", { token })).status, 403);
  }
  for (const wrong of [{}, { ...room, name: " " }, { ...room, capacity: 0 }, { ...room, capacity: 2.5 }, { ...room, available: "yes" }]) {
    assert.equal((await call("POST", "/resources", { token: admin, body: wrong })).status, 422, JSON.stringify(wrong));
  }
  const { id, status } = await call("POST", "/resources", { token: admin, body: room });
  assert.equal(status, 201);
  assert.equal((await call("POST", "/resources", { token: admin, body: room })).status, 409);
  const edited = await call("PATCH", `/resources/${id}`, { token: admin, body: { capacity: 8 } });
  assert.deepEqual([edited.name, edited.capacity, edited.available], ["D 001", 8, true]);

  await call("POST", "/bookings", { token: student, body: slot(10, 11, id) });
  assert.equal((await call("DELETE", `/resources/${id}`, { token: admin })).status, 409);
  assert.equal((await call("PATCH", `/resources/${id}`, { token: admin, body: { available: false } })).status, 200);
  assert.equal((await call("POST", "/bookings", { token: student, body: slot(12, 13, id) })).status, 422);

  const spare = await call("POST", "/resources", { token: admin, body: { ...room, name: "D 002" } });
  assert.equal((await call("DELETE", `/resources/${spare.id}`, { token: admin })).status, 200);
  assert.equal((await call("GET", `/resources/${spare.id}`)).status, 404);
});

test("only an admin changes roles, and the change counts at once", async () => {
  const admin = await login("admin", "admin123");
  const { accessToken: token, user } = await call("POST", "/auth/register", { body: { username: "promoted", password: "longenough" } });
  const setRole = (as, role, id = user.id) => call("PATCH", `/users/${id}/role`, { token: as, body: { role } });
  assert.equal((await setRole(token, "admin")).status, 403);
  assert.equal((await call("GET", "/users", { token })).status, 403);
  assert.equal((await setRole(admin, "owner")).status, 422);
  assert.equal((await setRole(admin, "staff")).status, 200);
  assert.equal((await call("GET", "/bookings", { token })).status, 200, "works with the token from before");
  assert.equal((await setRole(admin, "student")).status, 200);
  assert.equal((await call("GET", "/bookings", { token })).status, 403);
  const people = (await call("GET", "/users", { token: admin })).data;
  assert.equal("password_hash" in people[0], false);
  assert.equal((await setRole(admin, "student", people.find((person) => person.username === "admin").id)).status, 409);
});
