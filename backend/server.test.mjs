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
const login = async (username) => (await call("POST", "/auth/login", { body: { username, password: "pass1234" } })).accessToken;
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
  assert.equal((await move("confirmed")).status, 200);
  assert.equal((await move("pending")).status, 409);
  assert.equal((await move("confirmed")).message, "This booking is already confirmed");
  assert.equal((await move("done")).status, 422);
  assert.equal((await call("GET", "/bookings", { token: staff })).data.find((b) => b.id === id).username, "student1");
});
