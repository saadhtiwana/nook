import Image from "next/image";
import type { Room } from "@/lib/normalize";

// The chair colour, picked by room so neighbours in a list look different.
const colors = ["blue", "mint", "sun"];

type Props = { room: Pick<Room, "id" | "capacity" | "available">; sizes: string; className?: string; priority?: boolean };

/** A 3D room with as many chairs as the room has seats, to the nearest even number from 2 to 12. */
export function RoomImage({ room, sizes, className = "", priority }: Props) {
  const seats = Math.min(12, Math.max(2, Math.ceil((room.capacity ?? 4) / 2) * 2));
  const hash = [...room.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <span className={`block shrink-0 overflow-hidden bg-mist ${room.available === false ? "grayscale [&>img]:opacity-50" : ""} ${className}`}>
      <Image
        src={`/rooms/${colors[hash % colors.length]}-${seats}.webp`}
        alt=""
        width={1000}
        height={833}
        sizes={sizes}
        priority={priority}
        className="h-full w-full object-contain p-[6%]"
      />
    </span>
  );
}
