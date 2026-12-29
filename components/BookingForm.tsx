"use client";

import { useState } from "react";
import { formatSlot } from "@/lib/dates";
import type { BookingInput, Room } from "@/lib/normalize";
import { Alert } from "./Alert";

type Props = {
  rooms: Room[];
  initialRoomId?: string;
  pending?: boolean;
  booked?: boolean;
  error?: Error | null;
  /** Call onBooked once the API has accepted the booking. */
  onSubmit: (input: BookingInput, onBooked: () => void) => void;
  /** Called when the visitor changes the form after a success or an error. */
  onDismiss?: () => void;
};

const DAYS_AHEAD = 60;
// shortcut: rooms start on the hour from 08:00 to 19:00, change these if the API publishes opening hours
const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i + 8).padStart(2, "0")}:00`);
const LENGTHS = [
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "1 hour" },
  { minutes: 120, label: "2 hours" },
  { minutes: 180, label: "3 hours" },
];

/** A date input needs the local date, which toISOString does not give. */
function localDate(daysFromNow: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function BookingForm({ rooms, initialRoomId = "", pending, booked, error, onSubmit, onDismiss }: Props) {
  const [roomId, setRoomId] = useState(initialRoomId);
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [submitted, setSubmitted] = useState(false);

  const room = rooms.find(({ id }) => id === roomId);
  const isPast = (value: string) => date !== "" && new Date(`${date}T${value}`) <= new Date();
  const start = date && hour && !isPast(hour) ? new Date(`${date}T${hour}`) : null;
  const end = start && new Date(start.getTime() + minutes * 60_000);

  const missing = submitted && {
    room: !room && "Choose a room",
    date: (!date || date < localDate(0) || date > localDate(DAYS_AHEAD)) && `Choose a date in the next ${DAYS_AHEAD} days`,
    hour: !start && "Choose a start time",
  };

  function change(update: () => void) {
    update();
    if (error || booked) onDismiss?.();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const inRange = date >= localDate(0) && date <= localDate(DAYS_AHEAD);
    if (!room || !inRange || !start || !end) return;
    onSubmit({ roomId, start: start.toISOString(), end: end.toISOString() }, () => {
      setHour("");
      setSubmitted(false);
    });
  }

  const problem = (id: string, message: string | false) =>
    message && (
      <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-red">
        {message}
      </p>
    );

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Book a room" className="card">
      <h2 className="text-xl">New booking</h2>
      <fieldset disabled={pending} className="mt-6 min-w-0 space-y-6">
        <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
          <div>
            <label htmlFor="room" className="text-sm font-medium">
              Room
            </label>
            <select
              id="room"
              value={room ? roomId : ""}
              onChange={(event) => change(() => setRoomId(event.target.value))}
              aria-invalid={Boolean(missing && missing.room)}
              aria-describedby="room-problem"
              className="field"
            >
              <option value="" disabled>
                Select a room
              </option>
              {rooms.map((option) => (
                <option key={option.id} value={option.id} disabled={option.available === false}>
                  {option.name}
                  {option.available === false ? " (unavailable)" : option.capacity !== null && ` (${option.capacity} seats)`}
                </option>
              ))}
            </select>
            {missing && problem("room-problem", missing.room)}
          </div>
          <div>
            <label htmlFor="date" className="text-sm font-medium">
              Date
            </label>
            <input
              id="date"
              type="date"
              min={localDate(0)}
              max={localDate(DAYS_AHEAD)}
              value={date}
              onChange={(event) => change(() => setDate(event.target.value))}
              aria-invalid={Boolean(missing && missing.date)}
              aria-describedby="date-problem"
              className="field"
            />
            {missing && problem("date-problem", missing.date)}
          </div>
        </div>

        <fieldset aria-describedby="hour-problem">
          <legend className="mb-2 text-sm font-medium">Start time</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {HOURS.map((value) => (
              <label key={value} className="relative">
                <input
                  type="radio"
                  name="hour"
                  checked={hour === value && !isPast(value)}
                  onChange={() => change(() => setHour(value))}
                  disabled={isPast(value)}
                  className="peer sr-only"
                />
                <span className="choice">{value}</span>
              </label>
            ))}
          </div>
          {missing && problem("hour-problem", missing.hour)}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Length</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LENGTHS.map((option) => (
              <label key={option.minutes} className="relative">
                <input
                  type="radio"
                  name="minutes"
                  checked={minutes === option.minutes}
                  onChange={() => change(() => setMinutes(option.minutes))}
                  className="peer sr-only"
                />
                <span className="choice">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <div className="mt-7 space-y-4 border-t border-rule pt-6">
        {error && <Alert tone="bad">{error.message}</Alert>}
        {booked && <Alert tone="good">Room booked. It is in your list.</Alert>}
        {room && start && end && (
          <p>
            <span className="font-semibold">{room.name}</span>
            <span className="block text-slate">{formatSlot(start.toISOString(), end.toISOString())}</span>
          </p>
        )}
        <button className="button w-full" disabled={pending}>
          {pending ? "Booking" : "Book room"}
        </button>
      </div>
    </form>
  );
}
