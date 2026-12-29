import Link from "next/link";
import type { Room } from "@/lib/normalize";
import { Availability } from "./Availability";
import { RoomImage } from "./RoomImage";

export function ResourceCard({ room, index = 0 }: { room: Room; index?: number }) {
  return (
    <li className="rise" style={{ animationDelay: `${index * 40}ms` }}>
      <Link href={`/resources/${encodeURIComponent(room.id)}`} className="group block">
        <RoomImage room={room} sizes="(min-width: 1024px) 360px, 45vw" className="aspect-[5/4] rounded-2xl [&>img]:transition-transform [&>img]:duration-500 [&>img]:ease-smooth group-hover:[&>img]:scale-105" />
        <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-xl font-semibold tracking-tight group-hover:underline">{room.name}</span>
          {room.capacity !== null && <span className="text-[0.9375rem] font-medium">{room.capacity} seats</span>}
        </span>
        <span className="mt-0.5 block text-[0.9375rem] text-slate">{room.location}</span>
        <Availability available={room.available} />
      </Link>
    </li>
  );
}
