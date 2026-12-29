"use client";

import { useState } from "react";
import { formatSlot, toDateValue } from "@/lib/dates";
import type { BookingInput, Room } from "@/lib/normalize";
import { Alert } from "./Alert";
import { DatePicker } from "./DatePicker";
import { RoomImage } from "./RoomImage";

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

function localDate(daysFromNow: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return toDateValue(date);
}

export function BookingForm({ rooms, initialRoomId = "", pending, booked, error, onSubmit, onDismiss }: Props) {
  const [roomId, setRoomId] = useState(initialRoomId);
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [submitted, setSubmitted] = useState(false);

  const room = rooms.find(({ id }) => id === roomId);
  // The room the visitor came from goes first, so it is in view without scrolling.
  const listed = rooms.toSorted((a, b) => Number(b.id === initialRoomId) - Number(a.id === initialRoomId));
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
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <fieldset aria-describedby="room-problem" className="min-w-0">
            <legend className="mb-2 text-sm font-medium">Room</legend>
            <div className="h-72 divide-y divide-rule overflow-y-auto rounded-xl border border-rule">
              {listed.map((option) => (
                <label
                  key={option.id}
                  className="relative flex cursor-pointer items-center gap-3 p-2.5 hover:bg-mist has-checked:bg-sky has-disabled:pointer-events-none has-disabled:text-slate has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-blue"
                >
                  <input
                    type="radio"
                    name="room"
                    checked={roomId === option.id}
                    onChange={() => change(() => setRoomId(option.id))}
                    disabled={option.available === false}
                    className="peer sr-only"
                  />
                  <RoomImage room={option} sizes="56px" className="size-14 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{option.name}</span>
                    <span className="block text-sm text-slate">
                      {option.available === false ? "Unavailable" : option.capacity !== null && `${option.capacity} seats`}
                    </span>
                  </span>
                  <svg viewBox="0 0 20 20" className="mr-1 hidden size-5 shrink-0 fill-none stroke-blue stroke-2 peer-checked:block" aria-hidden="true">
                    <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </label>
              ))}
            </div>
            {missing && problem("room-problem", missing.room)}
          </fieldset>
          <fieldset aria-describedby="date-problem" className="min-w-0">
            <legend className="sr-only">Date</legend>
            <DatePicker value={date} min={localDate(0)} max={localDate(DAYS_AHEAD)} onChange={(value) => change(() => setDate(value))} />
            {missing && problem("date-problem", missing.date)}
          </fieldset>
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
