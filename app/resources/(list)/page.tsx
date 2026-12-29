import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { ResourceCard } from "@/components/ResourceCard";
import { SearchBox } from "@/components/SearchBox";
import { CardsSkeleton } from "@/components/Skeleton";
import { apiFetch } from "@/lib/api";
import { logger } from "@/lib/logger";
import { toRoomPage } from "@/lib/normalize";

export const metadata: Metadata = { title: "Rooms" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

type Props = { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> };

export default async function ResourcesPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = [params.q].flat()[0]?.trim() ?? "";
  const page = Math.max(1, parseInt([params.page].flat()[0] ?? "1", 10) || 1);

  return (
    <div className="page">
      <div className="flex flex-col gap-x-10 gap-y-5 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl sm:text-4xl">Find a room</h1>
        <div className="w-full md:max-w-md">
          <SearchBox key={q} defaultValue={q} />
        </div>
      </div>
      {/* The page is sent at once and the rooms follow. The key shows the grey shapes again for a new search or page. */}
      <Suspense key={`${page} ${q}`} fallback={<CardsSkeleton />}>
        <RoomList q={q} page={page} />
      </Suspense>
    </div>
  );
}

async function RoomList({ q, page }: { q: string; page: number }) {
  const correlationId = (await headers()).get("x-correlation-id");
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (q) query.set("q", q);
  const res = await apiFetch(`/resources?${query}`, { correlationId, cache: "no-store" });
  logger.child({ correlationId }).info({ status: res.status, page, q }, "rooms loaded");
  if (!res.ok) throw new Error(`Room list failed with status ${res.status}`);
  const { rooms, meta } = toRoomPage(await res.json());

  const pageHref = (target: number) => ({ pathname: "/resources", query: { ...(q && { q }), page: target } });

  return (
    <>
      {q && (
        <p className="mt-6">
          {meta.total} {meta.total === 1 ? "room matches" : "rooms match"} &quot;{q}&quot;.{" "}
          <Link href="/resources" className="link">
            Show all rooms
          </Link>
        </p>
      )}
      {rooms.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
          {rooms.map((room, i) => (
            <ResourceCard key={room.id} room={room} index={i} />
          ))}
        </ul>
      ) : (
        !q && <p className="mt-8">There are no rooms on this page.</p>
      )}

      {meta.totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-5">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="button button-quiet button-small">
              Previous
            </Link>
          )}
          <span className="text-slate">
            Page {page} of {meta.totalPages}
          </span>
          {page < meta.totalPages && (
            <Link href={pageHref(page + 1)} className="button button-quiet button-small">
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
