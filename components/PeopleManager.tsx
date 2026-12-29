"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { request } from "@/lib/client";
import type { Person } from "@/lib/normalize";
import { ROLE_NAMES, type Role } from "@/lib/roles";
import { Alert } from "./Alert";
import { Segments } from "./Segments";
import { RowsSkeleton } from "./Skeleton";

const PEOPLE = ["people"];
const OPTIONS = (["student", "staff", "admin"] as const).map((role) => ({ value: role, label: ROLE_NAMES[role] }));

export function PeopleManager() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const people = useQuery({ queryKey: PEOPLE, queryFn: () => request<Person[]>("/api/admin/people") });

  const setRole = useMutation({
    mutationFn: ({ person, role }: { person: Person; role: Role }) => request(`/api/admin/people/${encodeURIComponent(person.id)}`, "PATCH", { role }),
    onMutate: async ({ person, role }) => {
      await queryClient.cancelQueries({ queryKey: PEOPLE });
      const previous = queryClient.getQueryData<Person[]>(PEOPLE);
      queryClient.setQueryData<Person[]>(PEOPLE, (current = []) => current.map((item) => (item.id === person.id ? { ...item, role } : item)));
      setNotice("");
      return { previous };
    },
    onSuccess: (_result, { person, role }) => setNotice(`${person.username} is now ${role === "admin" ? "an admin" : `a ${ROLE_NAMES[role].toLowerCase()}`}. Their menu changes the next time they log in.`),
    onError: (_error, _input, context) => queryClient.setQueryData(PEOPLE, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: PEOPLE }),
  });

  if (people.isPending) return <RowsSkeleton rows={6} />;
  if (people.isError) {
    return (
      <div className="space-y-4">
        <Alert>The list of people did not load. {people.error.message}</Alert>
        <button type="button" onClick={() => people.refetch()} className="button button-quiet button-small">
          Try again
        </button>
      </div>
    );
  }

  const shown = people.data.filter(({ username }) => username.includes(search.trim().toLowerCase()));
  return (
    <div className="rise space-y-5">
      <div className="flex min-h-11 flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p role="status" className="text-[0.9375rem] font-medium">
          {notice || (people.data.length === 1 ? "1 person" : `${people.data.length} people`)}
        </p>
        <input type="search" aria-label="Search people" placeholder="Username" value={search} onChange={(event) => setSearch(event.target.value)} className="field mt-0 md:w-64" />
      </div>
      {setRole.isError && <Alert>{setRole.error.message}</Alert>}
      {shown.length === 0 && <p className="text-slate">No one matches &quot;{search.trim()}&quot;.</p>}
      {shown.length > 0 && (
        <ul className="divide-y divide-rule rounded-2xl border border-rule">
          {shown.map((person) => (
            <li key={person.id} className="flex flex-col gap-x-6 gap-y-3 p-4 sm:flex-row sm:items-center sm:justify-between md:px-5">
              <p className="min-w-0 font-semibold break-words">{person.username}</p>
              {person.username === session?.user.name ? (
                <p className="text-[0.9375rem] text-slate">You, {ROLE_NAMES[person.role].toLowerCase()}</p>
              ) : (
                <Segments label={`Role of ${person.username}`} options={OPTIONS} value={person.role} onChange={(role) => role !== person.role && setRole.mutate({ person, role })} className="sm:w-80" />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
