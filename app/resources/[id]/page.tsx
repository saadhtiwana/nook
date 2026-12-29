import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Availability } from "@/components/Availability";
import { RoomImage } from "@/components/RoomImage";
import { apiFetch } from "@/lib/api";
import { toRoom } from "@/lib/normalize";

export const revalidate = 60;

// Nothing is built ahead. Each room is rendered on its first visit, then cached and revalidated.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ id: string }> };

async function getRoom(id: string) {
  const res = await apiFetch(`/resources/${encodeURIComponent(decodeURIComponent(id))}`, { next: { revalidate } });
  // Some APIs answer 400 or 422 for an id in the wrong format. To a visitor that is still an unknown room.
  if ([400, 404, 422].includes(res.status)) notFound();
  if (!res.ok) throw new Error(`Room lookup failed with status ${res.status}`);
  return toRoom(await res.json());
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getRoom((await params).id)).name };
}

export default async function RoomPage({ params }: Props) {
  const room = await getRoom((await params).id);

  return (
    <div className="page">
      <Link href="/resources" className="link">
        All rooms
      </Link>
      <article className="rise mt-5 grid gap-x-12 gap-y-6 md:grid-cols-[1.2fr_1fr] md:items-center">
        <RoomImage room={room} priority sizes="(min-width: 768px) 560px, 92vw" className="rounded-2xl" />
        <div>
          <Availability available={room.available} />
          <h1 className="mt-1 text-4xl break-words sm:text-5xl">{room.name}</h1>
          <p className="mt-3 text-slate">
            {room.location}
            {room.capacity !== null && <span className="block">{room.capacity} seats</span>}
          </p>
          {room.description && <p className="mt-4 text-lg">{room.description}</p>}
          {room.available !== false && (
            <Link href={{ pathname: "/dashboard", query: { room: room.id } }} prefetch={false} className="button mt-7 w-full sm:w-auto">
              Book this room
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
