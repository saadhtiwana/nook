"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ApiError, request } from "@/lib/client";
import { formatSlot } from "@/lib/dates";
import type { Booking, BookingInput, RoomPage } from "@/lib/normalize";
import { Alert } from "./Alert";
import { BookingForm } from "./BookingForm";
import { Status } from "./Status";

const BOOKINGS = ["bookings"];
const SAVING = "Saving";

export function Dashboard() {
  const queryClient = useQueryClient();
  const initialRoomId = useSearchParams().get("room") ?? "";

  const bookings = useQuery({ queryKey: BOOKINGS, queryFn: () => request<Booking[]>("/api/bookings") });
  // shortcut: the picker offers the first 100 rooms, add a search box if the campus has more
  const rooms = useQuery({ queryKey: ["rooms"], queryFn: () => request<RoomPage>("/api/resources?limit=100") });
  const findRoom = (id: string) => rooms.data?.rooms.find((room) => room.id === id);

  const create = useMutation({
    mutationFn: (input: BookingInput) => request<Booking>("/api/bookings", "POST", input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS);
      const optimistic: Booking = { ...input, id: "", roomName: findRoom(input.roomId)?.name ?? "", username: "", status: SAVING };
      queryClient.setQueryData<Booking[]>(BOOKINGS, (current = []) => [...current, optimistic]);
      return { previous };
    },
    onError: (_error, _input, context) => queryClient.setQueryData(BOOKINGS, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOKINGS }),
  });

  const sorted = bookings.data?.toSorted((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
      <div className="min-w-0 space-y-4">
        {rooms.isError && <Alert tone="bad">The room list did not load. {rooms.error.message}</Alert>}
        <BookingForm
          rooms={rooms.data?.rooms ?? []}
          initialRoomId={initialRoomId}
          pending={create.isPending}
          error={create.error}
          booked={create.isSuccess}
          onSubmit={(input, onBooked) => create.mutate(input, { onSuccess: onBooked })}
          onDismiss={() => create.reset()}
        />
      </div>

      <section aria-label="Your bookings" aria-busy={bookings.isPending} className="card min-w-0">
        <h2 className="text-xl">Your bookings</h2>
        {bookings.isPending && <p className="mt-4 text-slate">Loading your bookings.</p>}
        {bookings.isError && (
          <div className="mt-4 space-y-4">
            <Alert tone="bad">Your bookings did not load. {bookings.error.message}</Alert>
            {bookings.error instanceof ApiError && bookings.error.status === 401 ? (
              <Link href="/login?callbackUrl=/dashboard" className="button button-quiet button-small">
                Log in again
              </Link>
            ) : (
              <button type="button" onClick={() => bookings.refetch()} className="button button-quiet button-small">
                Try again
              </button>
            )}
          </div>
        )}
        {sorted?.length === 0 && <p className="mt-4 text-slate">You have no bookings yet.</p>}
        {sorted && sorted.length > 0 && (
          <ul className="mt-2 divide-y divide-rule">
            {sorted.map((booking) => (
              <li key={booking.id || SAVING} className="flex items-start justify-between gap-4 py-4 last:pb-0">
                <div className="min-w-0">
                  <p className="font-semibold break-words">{booking.roomName || findRoom(booking.roomId)?.name || `Room ${booking.roomId}`}</p>
                  <p className="mt-0.5 text-[0.9375rem] text-slate">{formatSlot(booking.start, booking.end)}</p>
                </div>
                <Status>{booking.status}</Status>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
