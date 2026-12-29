"use client";

import { useState } from "react";
import type { Room } from "@/lib/normalize";
import { Alert } from "./Alert";
import { RoomImage } from "./RoomImage";

export type RoomInput = Pick<Room, "name" | "location" | "description"> & { capacity: number; available: boolean };

type Props = {
  /** Left out when adding a room. */
  room?: Room;
  saving: boolean;
  deleting: boolean;
  error: Error | null;
  onSave: (input: RoomInput) => void;
  onDelete: () => void;
  onClose: () => void;
};

export function RoomForm({ room, saving, deleting, error, onSave, onDelete, onClose }: Props) {
  const [seats, setSeats] = useState(String(room?.capacity ?? 4));
  const [asking, setAsking] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      name: String(data.get("name")),
      location: String(data.get("location")),
      description: String(data.get("description")),
      capacity: Number(seats),
      available: data.has("available"),
    });
  }

  return (
    <form onSubmit={handleSubmit} aria-label={room ? `Edit ${room.name}` : "Add a room"} className="grid gap-6 p-4 md:grid-cols-[15rem_1fr] md:p-6">
      <div>
        <h2 className="text-xl">{room ? `Edit ${room.name}` : "Add a room"}</h2>
        {/* The picture shows as many chairs as the room has seats. */}
        <RoomImage room={{ id: room?.id ?? "", capacity: Number(seats) || 2, available: true }} sizes="240px" className="mt-4 aspect-[5/4] rounded-xl max-md:hidden" />
      </div>
      <fieldset disabled={saving || deleting} className="min-w-0 space-y-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_7rem]">
          <label className="block text-sm font-medium">
            Name
            <input name="name" required maxLength={40} defaultValue={room?.name} placeholder="B 205" autoFocus className="field" />
          </label>
          <label className="block text-sm font-medium">
            Seats
            <input name="seats" type="number" required min={1} max={500} step={1} inputMode="numeric" value={seats} onChange={(event) => setSeats(event.target.value)} className="field" />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Where it is
          <input name="location" required maxLength={80} defaultValue={room?.location} placeholder="Academic Block B, first floor" className="field" />
        </label>
        <label className="block text-sm font-medium">
          What people should know
          <input name="description" maxLength={300} defaultValue={room?.description} placeholder="Whiteboard and a wall screen" className="field" />
        </label>
        <label className="flex w-fit cursor-pointer items-center gap-3 text-[0.9375rem] font-medium">
          <input name="available" type="checkbox" defaultChecked={room?.available !== false} className="switch" />
          Open for booking
        </label>
        {error && <Alert>{error.message}</Alert>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {asking ? (
            <>
              <p className="mr-2 text-[0.9375rem] font-medium max-sm:w-full">Delete {room?.name} for good?</p>
              <button type="button" onClick={onDelete} aria-busy={deleting} className="button button-danger button-small">
                Delete room
              </button>
              <button type="button" onClick={() => setAsking(false)} className="button button-quiet button-small">
                Keep it
              </button>
            </>
          ) : (
            <>
              <button aria-busy={saving} className="button button-small">
                {room ? "Save changes" : "Add room"}
              </button>
              <button type="button" onClick={onClose} className="button button-quiet button-small">
                Close
              </button>
              {room && (
                <button type="button" onClick={() => setAsking(true)} className="link ml-auto text-[0.9375rem] text-red">
                  Delete
                </button>
              )}
            </>
          )}
        </div>
      </fieldset>
    </form>
  );
}
