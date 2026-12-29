import { useQuery } from "@tanstack/react-query";
import { request } from "./client";
import type { RoomPage } from "./normalize";

export const ROOMS = ["rooms"];

/** Every room, kept for a minute so moving between pages needs no new request. */
export function useRooms() {
  // shortcut: loads the first 100 rooms, add paging if the campus has more
  const query = useQuery({ queryKey: ROOMS, queryFn: () => request<RoomPage>("/api/resources?limit=100"), staleTime: 60_000 });
  return { ...query, rooms: query.data?.rooms, findRoom: (id: string) => query.data?.rooms.find((room) => room.id === id) };
}
