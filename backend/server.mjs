// Campus Resource Booking Service, variant 2: study rooms and bookings.
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { promisify } from "node:util";

const { DATABASE_URL, PORT = 4100 } = process.env;
if (DATABASE_URL && !process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
const SECRET = process.env.JWT_SECRET ?? randomBytes(32);

const ROLES = ["student", "staff", "admin"]; // Teachers have the staff role.
const TEAM = ["staff", "admin"];
const STATUSES = ["pending", "confirmed", "completed"];
const TOKEN_HOURS = 24 * 30; // As long as the frontend's own session.
const MAX_BOOKING_HOURS = 3;

/** Postgres when DATABASE_URL is set. Otherwise the same database engine in memory, for local work and tests. */
async function connect() {
  if (DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 5 });
    pool.on("error", (err) => console.error("idle database connection lost:", err.message));
    return pool;
  }
  const [{ PGlite }, { btree_gist }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("@electric-sql/pglite/contrib/btree_gist"),
  ]);
  const lite = new PGlite({ extensions: { btree_gist } });
  return { query: (sql, params) => (params ? lite.query(sql, params) : lite.exec(sql)) };
}

const hashKey = promisify(scrypt);
async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await hashKey(password, salt, 32)).toString("hex")}`;
}
async function passwordMatches(password, stored) {
  const [salt, hash] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await hashKey(password, salt, 32), hash);
}

const sign = (text) => createHmac("sha256", SECRET).update(text).digest();
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function createToken({ id, username, role }) {
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: id, username, role, exp: Date.now() / 1000 + TOKEN_HOURS * 3600 })}`;
  return `${body}.${sign(body).toString("base64url")}`;
}
function readToken(header) {
  const [head, payload, signature] = header?.match(/^Bearer (.+)$/)?.[1].split(".") ?? [];
  if (!signature) return null;
  const [given, expected] = [Buffer.from(signature, "base64url"), sign(`${head}.${payload}`)];
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const claims = JSON.parse(Buffer.from(payload, "base64url"));
  return claims.exp > Date.now() / 1000 ? { id: claims.sub } : null;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) fail(413, "Request is too large");
  }
  try {
    return Object(JSON.parse(raw));
  } catch {
    return fail(400, "Body must be valid JSON");
  }
}

/** The fields an admin may set on a room, checked. Fields that are not sent are left out. */
function readRoom(body, required = []) {
  for (const key of required) if (body[key] === undefined) fail(422, `${key} is required`);
  const room = {};
  for (const [key, max] of [["name", 40], ["location", 80], ["description", 300]]) {
    if (body[key] === undefined) continue;
    room[key] = String(body[key] ?? "").trim();
    if (room[key].length > max) fail(422, `The ${key} can be up to ${max} characters`);
    if (!room[key] && key !== "description") fail(422, `Enter a ${key}`);
  }
  if (body.capacity !== undefined) {
    room.capacity = Number(body.capacity);
    if (!Number.isInteger(room.capacity) || room.capacity < 1 || room.capacity > 500) fail(422, "Seats must be a whole number from 1 to 500");
  }
  if (body.available !== undefined) {
    if (typeof body.available !== "boolean") fail(422, "available must be true or false");
    room.available = body.available;
  }
  return room;
}
const nameTaken = (err) => (err.code === "23505" ? fail(409, "Another room already has that name") : Promise.reject(err));

const isId = (value) => /^[1-9]\d{0,8}$/.test(String(value));
const publicUser = ({ id, username, role }) => ({ id: String(id), username, role });
const publicRoom = (row) => ({ ...row, id: String(row.id) });
const publicBooking = (row) => ({
  id: String(row.id),
  resourceId: String(row.resource_id),
  resourceName: row.resource_name,
  username: row.username,
  startTime: row.start_time,
  endTime: row.end_time,
  status: row.status,
});
const BOOKING_ROWS = `select b.*, r.name as resource_name, u.username
  from bookings b join resources r on r.id = b.resource_id join users u on u.id = b.user_id`;

export async function start(port = PORT) {
  const db = await connect();
  await db.query(await readFile(new URL("schema.sql", import.meta.url), "utf8"));
  // The two test accounts named in the exam, and the first admin.
  // shortcut: these passwords are public in the repository, change them before real people use this
  for (const [username, password, role] of [
    ["student1", "pass1234", "student"],
    ["staff1", "pass1234", "staff"],
    ["admin", "admin123", "admin"],
  ]) {
    await db.query("insert into users (username, password_hash, role) values ($1, $2, $3) on conflict (username) do nothing", [
      username,
      await hashPassword(password),
      role,
    ]);
  }
  const unknownUserHash = await hashPassword(randomBytes(16).toString("hex"));

  const routes = [
    ["GET", "/health", async () => {
      await db.query("select 1", []);
      return [200, { status: "ok" }];
    }],

    ["POST", "/auth/register", async ({ body }) => {
      const username = String(body.username ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) fail(422, "Username must be 3 to 30 letters, numbers, dots or dashes");
      if (password.length < 8 || password.length > 100) fail(422, "Password must be at least 8 characters");
      // Everyone who signs up is a student. Only an admin can change that, below.
      const { rows } = await db.query(
        "insert into users (username, password_hash) values ($1, $2) on conflict (username) do nothing returning *",
        [username, await hashPassword(password)],
      );
      if (!rows[0]) fail(409, "That username is taken");
      return [201, { accessToken: createToken(rows[0]), user: publicUser(rows[0]) }];
    }],

    // shortcut: no limit on login attempts, add one before real students use this
    ["POST", "/auth/login", async ({ body }) => {
      const username = String(body.username ?? "").trim().toLowerCase();
      const { rows } = await db.query("select * from users where username = $1", [username]);
      // An unknown name takes as long to reject as a wrong password, so names cannot be guessed by timing.
      const matches = await passwordMatches(String(body.password ?? ""), rows[0]?.password_hash ?? unknownUserHash);
      if (!rows[0] || !matches) fail(401, "Invalid username or password");
      return [200, { accessToken: createToken(rows[0]), user: publicUser(rows[0]) }];
    }],

    ["GET", "/resources", async ({ query }) => {
      const whole = (name, fallback, max) => Math.min(max, Math.max(1, Math.trunc(Number(query.get(name))) || fallback));
      const [page, limit, q] = [whole("page", 1, 100_000), whole("limit", 10, 100), query.get("q") ?? ""];
      const match = "position(lower($1) in lower(name || ' ' || location)) > 0";
      const [found, count] = await Promise.all([
        db.query(`select * from resources where ${match} order by id limit $2 offset $3`, [q, limit, (page - 1) * limit]),
        db.query(`select count(*)::int as total from resources where ${match}`, [q]),
      ]);
      const { total } = count.rows[0];
      return [200, { data: found.rows.map(publicRoom), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }];
    }],

    ["GET", "/resources/:id", async ({ id }) => {
      const { rows } = isId(id) ? await db.query("select * from resources where id = $1", [id]) : { rows: [] };
      return rows[0] ? [200, publicRoom(rows[0])] : fail(404, "Room not found");
    }],

    ["POST", "/resources", async ({ body }) => {
      const room = { description: "", available: true, ...readRoom(body, ["name", "location", "capacity"]) };
      const { rows } = await db
        .query("insert into resources (name, location, capacity, available, description) values ($1, $2, $3, $4, $5) returning *", [
          room.name,
          room.location,
          room.capacity,
          room.available,
          room.description,
        ])
        .catch(nameTaken);
      return [201, publicRoom(rows[0])];
    }, ["admin"]],

    ["PATCH", "/resources/:id", async ({ id, body }) => {
      const { rows: current } = isId(id) ? await db.query("select * from resources where id = $1", [id]) : { rows: [] };
      if (!current[0]) fail(404, "Room not found");
      const room = { ...current[0], ...readRoom(body) };
      const { rows } = await db
        .query("update resources set name = $2, location = $3, capacity = $4, available = $5, description = $6 where id = $1 returning *", [
          id,
          room.name,
          room.location,
          room.capacity,
          room.available,
          room.description,
        ])
        .catch(nameTaken);
      return rows[0] ? [200, publicRoom(rows[0])] : fail(404, "Room not found");
    }, ["admin"]],

    ["DELETE", "/resources/:id", async ({ id }) => {
      if (!isId(id)) fail(404, "Room not found");
      const { rows } = await db
        .query("delete from resources where id = $1 returning id", [id])
        .catch((err) => (err.code === "23503" ? fail(409, "This room has bookings, so it cannot be deleted. Close it instead.") : Promise.reject(err)));
      return rows[0] ? [200, { id }] : fail(404, "Room not found");
    }, ["admin"]],

    // shortcut: returns the first 500 people, add paging when there are more
    ["GET", "/users", async () => {
      const { rows } = await db.query("select id, username, role from users order by username limit 500", []);
      return [200, { data: rows.map(publicUser) }];
    }, ["admin"]],

    ["PATCH", "/users/:id/role", async ({ id, body, user }) => {
      if (!ROLES.includes(body.role)) fail(422, `Role must be one of ${ROLES.join(", ")}`);
      // This also means there is always at least one admin.
      if (id === user.id) fail(409, "You cannot change your own role");
      const { rows } = isId(id) ? await db.query("update users set role = $2 where id = $1 returning *", [id, body.role]) : { rows: [] };
      return rows[0] ? [200, publicUser(rows[0])] : fail(404, "Person not found");
    }, ["admin"]],

    ["GET", "/bookings/mine", async ({ user }) => {
      const { rows } = await db.query(`${BOOKING_ROWS} where b.user_id = $1 order by b.start_time`, [user.id]);
      return [200, { data: rows.map(publicBooking) }];
    }, ROLES],

    // shortcut: returns the 200 latest bookings, add paging when there are more
    ["GET", "/bookings", async () => {
      const { rows } = await db.query(`${BOOKING_ROWS} order by b.start_time desc limit 200`, []);
      return [200, { data: rows.map(publicBooking) }];
    }, TEAM],

    ["POST", "/bookings", async ({ body, user }) => {
      const [start, end] = [new Date(body.startTime), new Date(body.endTime)];
      const { rows: rooms } = isId(body.resourceId)
        ? await db.query("select available from resources where id = $1", [body.resourceId])
        : { rows: [] };
      if (!rooms[0]) fail(422, "Choose a room that exists");
      if (!rooms[0].available) fail(422, "This room is closed for now");
      if (isNaN(start) || isNaN(end) || end <= start) fail(422, "End time must be after start time");
      if (end - start > MAX_BOOKING_HOURS * 3_600_000) fail(422, `A booking can last up to ${MAX_BOOKING_HOURS} hours`);
      if (start < new Date()) fail(422, "Start time has already passed");
      const { rows } = await db
        .query("insert into bookings (user_id, resource_id, start_time, end_time, status) values ($1, $2, $3, $4, $5) returning id", [
          user.id,
          body.resourceId,
          start.toISOString(),
          end.toISOString(),
          // Teachers and admins are the ones who confirm, so their own bookings need no second step.
          user.role === "student" ? "pending" : "confirmed",
        ])
        .catch((err) => (err.code === "23P01" ? fail(409, "Time slot overlaps with an existing booking") : Promise.reject(err)));
      const booking = await db.query(`${BOOKING_ROWS} where b.id = $1`, [rows[0].id]);
      return [201, publicBooking(booking.rows[0])];
    }, ROLES],

    ["DELETE", "/bookings/:id", async ({ id, user }) => {
      // Students reach only their own bookings. To them, anyone else's does not exist.
      const mine = "from bookings where id = $1 and (user_id = $2 or $3)";
      const values = [id, user.id, TEAM.includes(user.role)];
      if (!isId(id)) fail(404, "Booking not found");
      const { rows } = await db.query(`delete ${mine} and status <> 'completed' and start_time > now() returning id`, values);
      if (rows[0]) return [200, { id }];
      const { rows: kept } = await db.query(`select id ${mine}`, values);
      return kept[0] ? fail(409, "A booking can only be cancelled before it starts") : fail(404, "Booking not found");
    }, ROLES],

    ["PATCH", "/bookings/:id/status", async ({ id, body }) => {
      if (!STATUSES.includes(body.status)) fail(422, `Status must be one of ${STATUSES.join(", ")}`);
      const load = async () => (isId(id) ? (await db.query(`${BOOKING_ROWS} where b.id = $1`, [id])).rows[0] : null);
      const booking = (await load()) ?? fail(404, "Booking not found");
      const forward = STATUSES.indexOf(body.status) > STATUSES.indexOf(booking.status);
      // Matching on the old status keeps two staff members from moving the same booking twice.
      const { rows } = forward
        ? await db.query("update bookings set status = $1 where id = $2 and status = $3 returning id", [body.status, id, booking.status])
        : { rows: [] };
      if (!rows[0]) {
        const current = forward ? (await load()).status : booking.status;
        fail(409, current === body.status ? `This booking is already ${current}` : `A ${current} booking cannot go back to ${body.status}`);
      }
      return [200, publicBooking(await load())];
    }, TEAM],
  ].map(([method, path, run, roles]) => ({
    method,
    pattern: new RegExp(`^/api/v1${path.replace(":id", "(?<id>[^/]+)")}$`),
    run,
    roles,
  }));

  async function handle(req) {
    const url = new URL(req.url, "http://localhost");
    const matches = routes.filter(({ pattern }) => pattern.test(url.pathname));
    const route = matches.find(({ method }) => method === req.method) ?? fail(matches.length ? 405 : 404, "Not found");
    let user = null;
    if (route.roles) {
      const claims = readToken(req.headers.authorization) ?? fail(401, "Log in to continue");
      // The role comes from the database, not the token, so a changed role counts at once.
      const { rows } = await db.query("select id, role from users where id = $1", [claims.id]);
      if (!rows[0]) fail(401, "Log in to continue");
      user = { id: String(rows[0].id), role: rows[0].role };
      if (!route.roles.includes(user.role)) fail(403, "Your account cannot do this");
    }
    const body = ["GET", "DELETE"].includes(req.method) ? {} : await readJson(req);
    return route.run({ body, user, query: url.searchParams, id: url.pathname.match(route.pattern).groups?.id });
  }

  const server = createServer(async (req, res) => {
    const startedAt = Date.now();
    const [status, body] = await handle(req).catch((err) => {
      if (err instanceof HttpError) return [err.status, { message: err.message }];
      console.error(err);
      return [500, { message: "Something went wrong on the server" }];
    });
    res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    const correlationId = req.headers["x-correlation-id"];
    console.log(JSON.stringify({ time: new Date(), method: req.method, path: req.url.split("?")[0], status, durationMs: Date.now() - startedAt, correlationId }));
  });
  await new Promise((ready) => server.listen(port, ready));
  return server;
}

if (import.meta.main) {
  await start();
  console.log(`api listening on port ${PORT}`);
}
