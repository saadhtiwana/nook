"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError, request } from "@/lib/client";
import { formatSlot } from "@/lib/dates";
import { smoothly } from "@/lib/motion";
import type { Booking, BookingInput } from "@/lib/normalize";
import { useRooms } from "@/lib/useRooms";
import { Alert } from "./Alert";
import { BookingForm } from "./BookingForm";
import { BookingItem } from "./BookingItem";
import { Segments } from "./Segments";

const BOOKINGS = ["bookings"];
const SAVING = "Saving";

export function Dashboard() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const initialRoomId = useSearchParams().get("room") ?? "";

  const bookings = useQuery({ queryKey: BOOKINGS, queryFn: () => request<Booking[]>("/api/bookings") });
  const { rooms, error: roomsError, findRoom } = useRooms();

  const create = useMutation({
    mutationFn: (input: BookingInput) => request<Booking>("/api/bookings", "POST", input),
    onMutate: async (input) => {
      setTab("upcoming");
      setNotice("");
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS);
      const optimistic: Booking = { ...input, id: "", roomName: findRoom(input.roomId)?.name ?? "", username: "", status: SAVING };
      smoothly(() => queryClient.setQueryData<Booking[]>(BOOKINGS, (current = []) => [...current, optimistic]));
      return { previous };
    },
    onError: (_error, _input, context) => queryClient.setQueryData(BOOKINGS, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOKINGS }),
  });

  const cancel = useMutation({
    mutationFn: ({ id }: Booking) => request(`/api/bookings/${encodeURIComponent(id)}`, "DELETE"),
    onMutate: async (booking) => {
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS);
      smoothly(() => {
        queryClient.setQueryData<Booking[]>(BOOKINGS, (current = []) => current.filter(({ id }) => id !== booking.id));
        setNotice(`${booking.roomName} on ${formatSlot(booking.start, booking.end)} is cancelled.`);
      });
      return { previous };
    },
    onError: (_error, _booking, context) => {
      queryClient.setQueryData(BOOKINGS, context?.previous);
      setNotice("");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOKINGS }),
  });

  const sorted = bookings.data?.toSorted((a, b) => a.start.localeCompare(b.start)) ?? [];
  const isPast = ({ end, status }: Booking) => status === "completed" || new Date(end) <= new Date();
  const upcoming = sorted.filter((booking) => !isPast(booking));
  const past = sorted.filter(isPast).reverse();
  const shown = tab === "upcoming" ? upcoming : past;

  return (
    <div className="rise mt-8 grid items-start gap-6 lg:grid-cols-[1.7fr_1fr] lg:gap-8">
      <div className="min-w-0 space-y-4">
        {roomsError && !rooms && <Alert>The room list did not load. {roomsError.message}</Alert>}
        <BookingForm
          rooms={rooms}
          loading={!rooms && !roomsError}
          initialRoomId={initialRoomId}
          pending={create.isPending}
          error={create.error}
          booked={create.isSuccess ? create.variables : null}
          onSubmit={(input, onBooked) => create.mutate(input, { onSuccess: onBooked })}
          onDismiss={() => create.reset()}
        />
      </div>

      <section aria-label="Your bookings" aria-busy={bookings.isPending} className="card min-w-0">
        <h2 className="text-xl">Your bookings</h2>
        {bookings.isPending && (
          <div role="status" className="mt-5 space-y-5">
            <span className="sr-only">Loading your bookings</span>
            <div className="skeleton h-11" />
            <div className="skeleton aspect-[8/5]" />
            <div className="skeleton h-5 w-28" />
          </div>
        )}
        {bookings.isError && (
          <div className="mt-4 space-y-4">
            <Alert>Your bookings did not load. {bookings.error.message}</Alert>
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
        {bookings.data && (
          <div className="fade mt-5">
            <Segments
              label="Show bookings"
              value={tab}
              onChange={(value) => smoothly(() => setTab(value))}
              options={[
                { value: "upcoming", label: "Upcoming", count: upcoming.length },
                { value: "past", label: "Past", count: past.length },
              ]}
            />
            <p role="status" className="text-[0.9375rem] font-medium not-empty:mt-5">
              {notice}
            </p>
            {cancel.isError && (
              <div className="mt-5">
                <Alert>{cancel.error.message}</Alert>
              </div>
            )}
            {shown.length === 0 && (
              <p className="mt-6 text-slate">{tab === "upcoming" ? "No upcoming bookings. Pick a room and a time to make one." : "No past bookings yet."}</p>
            )}
            <ul className="mt-6 divide-y divide-rule">
              {shown.map((booking, i) => (
                <BookingItem key={booking.id || SAVING} booking={booking} room={findRoom(booking.roomId)} featured={tab === "upcoming" && i === 0} onCancel={() => cancel.mutate(booking)} />
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
