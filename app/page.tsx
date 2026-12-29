import Image from "next/image";
import Link from "next/link";
import { RoomImage } from "@/components/RoomImage";

export const dynamic = "force-static";

const sizes = [
  { id: "a", capacity: 2, label: "Pairs", detail: "A table for two" },
  { id: "b", capacity: 4, label: "Small groups", detail: "Up to 4 people" },
  { id: "c", capacity: 6, label: "Project teams", detail: "6 to 8 people" },
  { id: "d", capacity: 12, label: "Large groups", detail: "10 to 12 people" },
];

const rules = [
  { term: "Length", text: "From 30 minutes to 3 hours." },
  { term: "Start times", text: "On the hour, from 08:00 to 19:00, up to 60 days ahead." },
  { term: "Confirmation", text: "Your slot is held as soon as you book. Staff then confirm it." },
  { term: "Cancelling", text: "Cancel any time before the booking starts, and the slot opens again." },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-mist">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-x-12 gap-y-6 px-4 pt-12 pb-8 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:py-14">
          <div>
            <h1 className="text-[2.75rem] leading-[1.02] tracking-[-0.035em] sm:text-6xl">Study rooms, booked in a minute</h1>
            <p className="mt-5 max-w-md text-lg text-slate">Find a free room on campus, choose a time and reserve it for your group.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/resources" className="button">
                Find a room
              </Link>
              <Link href="/signup" className="button button-quiet">
                Create an account
              </Link>
            </div>
          </div>
          <Image src="/study-room.webp" alt="" width={1400} height={1167} priority sizes="(min-width: 1152px) 660px, 92vw" className="w-full" />
        </div>
      </section>
      <section className="page">
        <h2 className="text-2xl sm:text-3xl">A room for every group</h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {sizes.map(({ label, detail, ...room }) => (
            <li key={label}>
              <RoomImage room={{ ...room, available: true }} sizes="(min-width: 1024px) 260px, 45vw" className="aspect-[5/4] rounded-2xl" />
              <p className="mt-3 font-semibold">{label}</p>
              <p className="text-[0.9375rem] text-slate">{detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto grid w-full max-w-6xl gap-x-12 gap-y-6 px-4 pb-16 sm:px-8 sm:pb-24 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="text-2xl sm:text-3xl">Before you book</h2>
        <dl className="divide-y divide-rule border-y border-rule">
          {rules.map(({ term, text }) => (
            <div key={term} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-slate">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
