// The only file that knows the API's field names. Everything else uses the types below.

import type { Role } from "./roles";

type Raw = Record<string, unknown>;

export type Room = {
  id: string;
  name: string;
  location: string;
  capacity: number | null;
  description: string;
  /** null when the API does not say, since a room is then only busy per time slot. */
  available: boolean | null;
};

export type RoomPage = {
  rooms: Room[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type Booking = {
  id: string;
  roomId: string;
  roomName: string;
  /** Who booked it. Only staff see this. */
  username: string;
  start: string;
  end: string;
  status: string;
};

export type BookingInput = { roomId: string; start: string; end: string };

export type Person = { id: string; username: string; role: Role };

export const STATUSES = ["pending", "confirmed", "completed"] as const;

const asRaw = (value: unknown): Raw =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : {};

const pick = (raw: Raw, ...keys: string[]): unknown =>
  keys.map((key) => raw[key]).find((value) => value !== undefined && value !== null);

const text = (value: unknown): string => (value === undefined ? "" : String(value));

const unwrap = (body: unknown): unknown => asRaw(body).data ?? body;

function availability(raw: Raw): boolean | null {
  const value = pick(raw, "available", "isAvailable", "status");
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return ["available", "active", "open"].includes(value.toLowerCase());
  return null;
}

export function toRoom(body: unknown): Room {
  const raw = asRaw(unwrap(body));
  const capacity = Number(pick(raw, "capacity", "seats") ?? NaN);
  return {
    id: text(pick(raw, "id", "_id")),
    name: text(pick(raw, "name", "title")),
    location: text(pick(raw, "location", "building")),
    capacity: Number.isFinite(capacity) ? capacity : null,
    description: text(pick(raw, "description")),
    available: availability(raw),
  };
}

export function toRoomPage(body: unknown): RoomPage {
  const list = unwrap(body);
  const rooms = Array.isArray(list) ? list.map(toRoom) : [];
  const meta = asRaw(asRaw(body).meta);
  return {
    rooms,
    meta: {
      page: Number(meta.page ?? 1),
      limit: Number(meta.limit ?? rooms.length),
      total: Number(meta.total ?? rooms.length),
      totalPages: Number(meta.totalPages ?? 1),
    },
  };
}

export function toBooking(body: unknown): Booking {
  const raw = asRaw(unwrap(body));
  // The room arrives either as a plain id or as an embedded object.
  const ref = pick(raw, "resource", "room", "resourceId", "roomId");
  const room = asRaw(ref);
  return {
    id: text(pick(raw, "id", "_id")),
    roomId: text(typeof ref === "object" ? pick(room, "id", "_id") : ref),
    roomName: text(pick(raw, "resourceName", "roomName") ?? pick(room, "name", "title")),
    username: text(pick(raw, "username", "studentName") ?? pick(asRaw(raw.user), "username", "name")),
    start: text(pick(raw, "startTime", "start", "startsAt")),
    end: text(pick(raw, "endTime", "end", "endsAt")),
    status: text(pick(raw, "status")),
  };
}

export function toBookings(body: unknown): Booking[] {
  const list = unwrap(body);
  return Array.isArray(list) ? list.map(toBooking) : [];
}

export function toApiBooking(body: unknown) {
  const raw = asRaw(body);
  return { resourceId: raw.roomId, startTime: raw.start, endTime: raw.end };
}

export function toApiRoom(body: unknown) {
  const { name, location, capacity, description, available } = asRaw(body);
  return { name, location, capacity, description, available };
}

export function toPerson(body: unknown): Person {
  const raw = asRaw(unwrap(body));
  return { id: text(pick(raw, "id", "_id")), username: text(raw.username), role: raw.role as Role };
}

export function toPeople(body: unknown): Person[] {
  const list = unwrap(body);
  return Array.isArray(list) ? list.map(toPerson) : [];
}

export function toErrorMessage(body: unknown, fallback: string): string {
  const raw = asRaw(body);
  const value = pick(raw, "message", "error", "detail", "title");
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(String).join(". ");
  const nested = asRaw(value).message;
  return typeof nested === "string" ? nested : fallback;
}
