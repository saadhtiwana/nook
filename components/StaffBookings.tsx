"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/lib/client";
import { formatSlot } from "@/lib/dates";
import { STATUSES, type Booking } from "@/lib/normalize";
import { Alert } from "./Alert";
import { Status } from "./Status";

const KEY = ["staff-bookings"];
const ACTIONS: Record<string, string> = { confirmed: "Confirm", completed: "Mark completed" };

export function StaffBookings() {
  const queryClient = useQueryClient();
  const bookings = useQuery({ queryKey: KEY, queryFn: () => request<Booking[]>("/api/staff/bookings") });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      request<Booking>(`/api/staff/bookings/${encodeURIComponent(id)}/status`, "PATCH", { status }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });

  if (bookings.isPending) return <p className="mt-8 text-slate">Loading bookings.</p>;
  if (bookings.isError) {
    return (
      <div className="mt-8 max-w-lg space-y-4">
        <Alert tone="bad">The bookings did not load. {bookings.error.message}</Alert>
        <button type="button" onClick={() => bookings.refetch()} className="button button-quiet button-small">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-4">
      {move.isError && <Alert tone="bad">{move.error.message}</Alert>}
      {bookings.data.length === 0 && <p className="text-slate">No one has booked a room yet.</p>}
      <ul className="divide-y divide-rule border-y border-rule">
        {bookings.data.map(({ id, roomName, username, start, end, status }) => {
          const next = STATUSES[STATUSES.findIndex((value) => value === status) + 1];
          return (
            <li key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 py-4 md:grid-cols-[1fr_1.6fr_7rem_10rem]">
              <p className="min-w-0 max-md:row-start-1">
                <span className="block font-semibold">{roomName}</span>
                <span className="block truncate text-[0.9375rem] text-slate">{username}</span>
              </p>
              <p className="text-[0.9375rem] text-slate max-md:col-span-2 max-md:row-start-2">{formatSlot(start, end)}</p>
              <span className="justify-self-start max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
                <Status>{status}</Status>
              </span>
              {next && (
                <button
                  type="button"
                  disabled={move.isPending}
                  onClick={() => move.mutate({ id, status: next })}
                  className="button button-quiet button-small justify-self-start md:justify-self-end"
                >
                  {ACTIONS[next]}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
