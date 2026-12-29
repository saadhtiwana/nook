import { render, screen } from "@testing-library/react";
import { ResourceCard } from "@/components/ResourceCard";
import type { Room } from "@/lib/normalize";

const room: Room = { id: "7", name: "B 204", location: "Block B", capacity: 10, description: "", available: true };

test("ResourceCard shows whether the room is available", () => {
  const { rerender } = render(<ResourceCard room={room} />);
  expect(screen.getByRole("link", { name: /B 204/ })).toHaveTextContent("Available");

  rerender(<ResourceCard room={{ ...room, available: false }} />);
  expect(screen.getByRole("link", { name: /B 204/ })).toHaveTextContent("Unavailable");
});
