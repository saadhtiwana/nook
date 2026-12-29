"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { request } from "@/lib/client";
import { formatDay, formatSlot, formatTimes } from "@/lib/dates";
import { smoothly } from "@/lib/motion";
import { STATUSES, type Booking } from "@/lib/normalize";
import { useRooms } from "@/lib/useRooms";
import { Alert } from "./Alert";
import { RoomImage } from "./RoomImage";
import { Segments } from "./Segments";
import { RowsSkeleton } from "./Skeleton";
import { Status } from "./Status";

const KEY = ["staff-bookings"];
const CANCELLED = "cancelled";
const ACTIONS: Record<string, string> = { confirmed: "Confirm", completed: "Mark completed" };
const TABS = [
  { value: "pending", label: "New" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
];

export function StaffBookings() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("pending");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [asking, setAsking] = useState("");
  const bookings = useQuery({ queryKey: KEY, queryFn: () => request<Booking[]>("/api/staff/bookings") });
  const { findRoom } = useRooms();

  const change = useMutation({
    mutationFn: ({ booking: { id }, status }: { booking: Booking; status: string }) =>
      status === CANCELLED
        ? request(`/api/bookings/${encodeURIComponent(id)}`, "DELETE")
        : request(`/api/staff/bookings/${encodeURIComponent(id)}/status`, "PATCH", { status }),
    // The row changes at once, and goes back if the API refuses.
    onMutate: async ({ booking, status }) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData<Booking[]>(KEY);
      smoothly(() => {
        setAsking("");
        setNotice(`${booking.roomName} for ${booking.username}, ${formatSlot(booking.start, booking.end)}, is ${status}.`);
        queryClient.setQueryData<Booking[]>(KEY, (current = []) =>
          status === CANCELLED ? current.filter(({ id }) => id !== booking.id) : current.map((item) => (item.id === booking.id ? { ...item, status } : item)),
        );
      });
      return { previous };
    },
    onError: (_error, _input, context) => {
      setNotice("");
      queryClient.setQueryData(KEY, context?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });

  if (bookings.isPending) {
    return (
      <div className="mt-8 space-y-8">
        <div className="skeleton h-11 max-w-sm" />
        <RowsSkeleton />
      </div>
    );
  }
  if (bookings.isError) {
    return (
      <div className="mt-8 max-w-lg space-y-4">
        <Alert>The bookings did not load. {bookings.error.message}</Alert>
        <button type="button" onClick={() => bookings.refetch()} className="button button-quiet button-small">
          Try again
        </button>
      </div>
    );
  }

  const inTab = (booking: Booking, value: string) => value === "all" || booking.status === value;
  const term = search.trim().toLowerCase();
  const shown = bookings.data
    .filter((booking) => inTab(booking, tab) && `${booking.roomName} ${booking.username}`.toLowerCase().includes(term))
    .toSorted((a, b) => a.start.localeCompare(b.start));
  const days = Map.groupBy(shown, (booking) => formatDay(booking.start));

  return (
    <div className="rise mt-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Segments
          label="Show bookings"
          value={tab}
          onChange={(value) => smoothly(() => setTab(value))}
          options={TABS.map((option) => ({ ...option, count: bookings.data.filter((booking) => inTab(booking, option.value)).length }))}
        />
        <input
          type="search"
          aria-label="Search bookings"
          placeholder="Room or person"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="field mt-0 md:w-64"
        />
      </div>
      <p role="status" className="text-[0.9375rem] font-medium not-empty:mt-5">
        {notice}
      </p>
      <div className="mt-8 space-y-8">
        {change.isError && <Alert>{change.error.message}</Alert>}
        {shown.length === 0 && (
          <p className="text-slate">{term ? `No bookings here match "${search.trim()}".` : tab === "pending" ? "Nothing is waiting for you." : "No bookings here yet."}</p>
        )}
        {[...days].map(([day, list]) => (
          <section key={day} aria-label={day}>
            <h2 className="text-lg">{day}</h2>
            <ul className="mt-3 divide-y divide-rule rounded-2xl border border-rule">
              {list.map((booking) => {
                const { id, roomId, roomName, username, start, end, status } = booking;
                const next = STATUSES[STATUSES.findIndex((value) => value === status) + 1];
                const room = findRoom(roomId);
                const canCancel = status !== "completed" && new Date(start) > new Date();
                return (
                  <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 md:px-5" style={{ viewTransitionName: `booking-${id}` }}>
                    <RoomImage room={room ?? { id: roomId, capacity: null, available: null }} sizes="56px" className="size-14 rounded-lg" />
                    <p className="min-w-0 flex-1 md:flex-[1.4]">
                      <span className="block font-semibold">{roomName}</span>
                      <span className="block text-[0.9375rem] text-slate">{room?.location}</span>
                    </p>
                    <p className="min-w-0 text-[0.9375rem] max-md:order-1 max-md:w-full md:flex-1">
                      <span className="font-medium md:block">{formatTimes(start, end)}</span>
                      <span className="break-words text-slate max-md:ml-2">{username}</span>
                    </p>
                    <span className="self-start md:w-24 md:self-center">
                      <Status>{status}</Status>
                    </span>
                    <span className="flex items-center gap-4 max-md:order-2 max-md:w-full max-md:flex-row-reverse max-md:justify-end md:w-60 md:justify-end">
                      {asking === id ? (
                        <>
                          <button type="button" onClick={() => setAsking("")} autoFocus className="button button-quiet button-small">
                            Keep it
                          </button>
                          <button type="button" onClick={() => change.mutate({ booking, status: CANCELLED })} className="button button-danger button-small">
                            Cancel booking
                          </button>
                        </>
                      ) : (
                        <>
                          {canCancel && (
                            <button type="button" onClick={() => setAsking(id)} aria-label={`Cancel ${roomName} for ${username}`} className="link text-[0.9375rem] text-slate">
                              Cancel
                            </button>
                          )}
                          {next && (
                            <button type="button" onClick={() => change.mutate({ booking, status: next })} className={`button button-small ${next === "confirmed" ? "" : "button-quiet"}`}>
                              {ACTIONS[next]}
                            </button>
                          )}
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
