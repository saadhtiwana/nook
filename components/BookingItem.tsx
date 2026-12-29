"use client";

import Link from "next/link";
import { useState } from "react";
import { calendarHref } from "@/lib/calendar";
import { formatSlot, timeUntil } from "@/lib/dates";
import { smoothly } from "@/lib/motion";
import type { Booking, Room } from "@/lib/normalize";
import { RoomImage } from "./RoomImage";
import { Status } from "./Status";

type Props = {
  booking: Booking;
  room?: Room;
  /** The next booking gets a large picture and a countdown. */
  featured?: boolean;
  onCancel: () => void;
};

export function BookingItem({ booking, room, featured, onCancel }: Props) {
  const [asking, setAsking] = useState(false);

  const name = booking.roomName || room?.name || `Room ${booking.roomId}`;
  const now = new Date();
  const ended = new Date(booking.end) <= now;
  const canCancel = new Date(booking.start) > now && booking.status !== "completed";
  const picture = room ?? { id: booking.roomId, capacity: null, available: null };

  return (
    <li className="py-5 first:pt-0 last:pb-0" style={{ viewTransitionName: `booking-${booking.id || "new"}` }}>
      {featured && <RoomImage room={picture} sizes="(min-width: 1024px) 340px, 92vw" className="mb-4 aspect-[8/5] rounded-xl" />}
      <div className="flex gap-4">
        {!featured && <RoomImage room={picture} sizes="56px" className="size-14 rounded-lg" />}
        <div className="min-w-0 flex-1">
          {featured && <p className="text-sm font-semibold text-slate">{timeUntil(booking.start, booking.end)}</p>}
          <div className="flex items-baseline justify-between gap-3">
            <Link href={`/resources/${encodeURIComponent(booking.roomId)}`} className={`font-semibold break-words hover:underline ${featured ? "text-xl tracking-tight" : ""}`}>
              {name}
            </Link>
            <Status>{booking.status}</Status>
          </div>
          <p className="mt-0.5 text-[0.9375rem]">{formatSlot(booking.start, booking.end)}</p>
          {featured && room && <p className="mt-0.5 text-[0.9375rem] text-slate">{room.location}</p>}

          {booking.id && !ended && !asking && (
            <div className={`flex items-center gap-5 text-[0.9375rem] ${featured ? "mt-4" : "mt-2"}`}>
              <a href={calendarHref({ ...booking, roomName: name }, room?.location ?? "")} download={`${name}.ics`} className={featured ? "button button-quiet button-small" : "link"}>
                Add to calendar
              </a>
              {canCancel && (
                <button type="button" onClick={() => smoothly(() => setAsking(true))} aria-label={`Cancel ${name}`} className="link text-slate">
                  Cancel
                </button>
              )}
            </div>
          )}
          {asking && (
            <div role="group" aria-label={`Cancel ${name}`} className="mt-4 space-y-3 border-t border-rule pt-4">
              <p className="text-[0.9375rem] font-medium">Cancel this booking? The time opens up for others.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={onCancel} className="button button-danger button-small">
                  Cancel booking
                </button>
                <button type="button" onClick={() => smoothly(() => setAsking(false))} autoFocus className="button button-quiet button-small">
                  Keep it
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
