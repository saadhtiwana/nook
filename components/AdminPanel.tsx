"use client";

import { useState } from "react";
import { PeopleManager } from "./PeopleManager";
import { RoomManager } from "./RoomManager";
import { Segments } from "./Segments";

export function AdminPanel() {
  const [tab, setTab] = useState<"rooms" | "people">("rooms");
  return (
    <div className="mt-8 space-y-6">
      <Segments
        label="Manage"
        value={tab}
        onChange={setTab}
        options={[
          { value: "rooms", label: "Rooms" },
          { value: "people", label: "People" },
        ]}
        className="max-w-xs"
      />
      {tab === "rooms" ? <RoomManager /> : <PeopleManager />}
    </div>
  );
}
