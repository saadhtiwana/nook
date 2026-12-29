"use client";

import { useState } from "react";
import { toDateValue } from "@/lib/dates";

const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full" });
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Props = {
  /** Dates are yyyy-mm-dd in the visitor's own time zone. */
  value: string;
  min: string;
  max: string;
  onChange: (value: string) => void;
};

/** A month of radio buttons, so the arrow keys and screen readers work as they do for any radio group. */
export function DatePicker({ value, min, max, onChange }: Props) {
  const [year, month] = min.split("-").map(Number);
  const [offset, setOffset] = useState(0);
  const first = new Date(year, month - 1 + offset, 1);
  const blanks = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1));

  const arrow = (label: string, step: number, path: string, disabled: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={() => setOffset(offset + step)}
      className="grid size-10 place-items-center rounded-lg hover:bg-mist disabled:pointer-events-none disabled:opacity-30"
    >
      <svg viewBox="0 0 20 20" className="size-5 fill-none stroke-current stroke-[1.75]" aria-hidden="true">
        <path d={path} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <p aria-live="polite" className="font-semibold">
          {monthName.format(first)}
        </p>
        <div className="-mr-2 flex">
          {arrow("Previous month", -1, "M12 5l-5 5 5 5", offset === 0)}
          {arrow("Next month", 1, "M8 5l5 5-5 5", toDateValue(days[length - 1]) >= max)}
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center">
        {WEEKDAYS.map((name) => (
          <span key={name} aria-hidden="true" className="pb-1.5 text-xs font-medium text-slate">
            {name}
          </span>
        ))}
        {days.map((day, i) => {
          const date = toDateValue(day);
          return (
            <label key={date} className="relative" style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}>
              <input
                type="radio"
                name="date"
                value={date}
                aria-label={fullDate.format(day)}
                checked={value === date}
                disabled={date < min || date > max}
                onChange={() => onChange(date)}
                className="peer sr-only"
              />
              <span className="day">{i + 1}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
