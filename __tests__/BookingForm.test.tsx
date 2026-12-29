import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookingForm } from "@/components/BookingForm";

test("BookingForm shows a validation message when submitted empty", async () => {
  const onSubmit = jest.fn();
  render(<BookingForm rooms={[]} onSubmit={onSubmit} />);

  await userEvent.click(screen.getByRole("button", { name: "Book room" }));

  expect(screen.getByText("Choose a room")).toBeVisible();
  expect(screen.getByText("Choose a start time")).toBeVisible();
  expect(screen.getAllByRole("alert")).toHaveLength(3);
  expect(onSubmit).not.toHaveBeenCalled();
});
