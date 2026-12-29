import Link from "next/link";
import type { Room } from "@/lib/normalize";
import { Availability } from "./Availability";
import { RoomImage } from "./RoomImage";

export function ResourceCard({ room }: { room: Room }) {
  return (
    <li>
      <Link href={`/resources/${encodeURIComponent(room.id)}`} className="group block">
        <RoomImage room={room} sizes="(min-width: 1024px) 360px, 45vw" className="aspect-[5/4] rounded-xl" />
        <span className="mt-3 block text-lg font-semibold group-hover:underline">{room.name}</span>
        <span className="block text-[0.9375rem] text-slate">
          {room.location}
          {room.capacity !== null && <span className="block">{room.capacity} seats</span>}
        </span>
        <Availability available={room.available} />
      </Link>
    </li>
  );
}
