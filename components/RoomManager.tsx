"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { request } from "@/lib/client";
import { smoothly } from "@/lib/motion";
import type { Room } from "@/lib/normalize";
import { ROOMS, useRooms } from "@/lib/useRooms";
import { Alert } from "./Alert";
import { RoomForm, type RoomInput } from "./RoomForm";
import { RoomImage } from "./RoomImage";
import { RowsSkeleton } from "./Skeleton";

const NEW = "new";
const url = (id: string) => `/api/admin/rooms/${encodeURIComponent(id)}`;

export function RoomManager() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { rooms, error, refetch } = useRooms();
  /** The id of the room being edited, or NEW. */
  const [open, setOpen] = useState("");
  const [notice, setNotice] = useState("");

  async function finish(message: string) {
    await queryClient.invalidateQueries({ queryKey: ROOMS });
    // Pages the browser has already loaded still show the old room.
    router.refresh();
    smoothly(() => {
      setOpen("");
      setNotice(message);
    });
  }
  const save = useMutation({
    mutationFn: (input: RoomInput) => (open === NEW ? request<Room>("/api/admin/rooms", "POST", input) : request<Room>(url(open), "PATCH", input)),
    onSuccess: ({ name }) => finish(open === NEW ? `${name} is added.` : `${name} is saved.`),
  });
  const remove = useMutation({
    mutationFn: (room: Room) => request(url(room.id), "DELETE"),
    onSuccess: (_result, { name }) => finish(`${name} is deleted.`),
  });

  function show(id: string) {
    save.reset();
    remove.reset();
    smoothly(() => {
      setOpen(id);
      setNotice("");
    });
  }
  const form = (room?: Room) => (
    <RoomForm
      key={room?.id ?? NEW}
      room={room}
      saving={save.isPending}
      deleting={remove.isPending}
      error={save.error ?? remove.error}
      onSave={(input) => save.mutate(input)}
      onDelete={() => room && remove.mutate(room)}
      onClose={() => show("")}
    />
  );

  if (error && !rooms) {
    return (
      <div className="space-y-4">
        <Alert>The rooms did not load. {error.message}</Alert>
        <button type="button" onClick={() => refetch()} className="button button-quiet button-small">
          Try again
        </button>
      </div>
    );
  }
  if (!rooms) return <RowsSkeleton rows={6} />;

  return (
    <div className="rise space-y-5">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p role="status" className="text-[0.9375rem] font-medium">
          {notice || `${rooms.length} rooms`}
        </p>
        {open !== NEW && (
          <button type="button" onClick={() => show(NEW)} className="button">
            Add a room
          </button>
        )}
      </div>
      {open === NEW && <div className="rise rounded-2xl border border-rule">{form()}</div>}
      <ul className="divide-y divide-rule rounded-2xl border border-rule">
        {rooms.map((room) => (
          <li key={room.id} style={{ viewTransitionName: `room-${room.id}` }}>
            {open === room.id ? (
              form(room)
            ) : (
              <div className="flex items-center gap-4 p-4 md:px-5">
                <RoomImage room={room} sizes="56px" className="size-14 rounded-lg" />
                <p className="min-w-0 flex-1">
                  <span className="block font-semibold">{room.name}</span>
                  <span className="block text-[0.9375rem] text-slate">{room.location}</span>
                  <span className="block text-[0.9375rem] md:hidden">
                    {room.capacity} seats{room.available === false && ", closed"}
                  </span>
                </p>
                <p className="w-24 text-[0.9375rem] max-md:hidden">
                  <span className="block font-medium">{room.capacity} seats</span>
                  {room.available === false && <span className="block text-slate">Closed</span>}
                </p>
                <button type="button" onClick={() => show(room.id)} aria-label={`Edit ${room.name}`} className="button button-quiet button-small">
                  Edit
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
