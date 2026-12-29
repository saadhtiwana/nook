import { expect, test, type Page } from "@playwright/test";

async function logIn(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Log in" }).click();
}

async function book(page: Page, room: string, from: string, length: string) {
  const form = page.getByRole("form");
  const tomorrow = new Date(Date.now() + 86_400_000);
  await form.locator("label", { hasText: room }).click();
  if (tomorrow.getDate() === 1) await form.getByRole("button", { name: "Next month" }).click();
  await form.locator("label", { has: page.locator(`[value="${tomorrow.toLocaleDateString("en-CA")}"]`) }).click();
  await form.locator("label", { hasText: from }).click();
  await form.locator("label", { hasText: length }).click();
  await form.getByRole("button", { name: "Book room" }).click();
}

test("student1 books a room, sees it in the list, and an overlap is rolled back", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await logIn(page, "student1");
  await expect(page).toHaveURL(/\/dashboard/);

  const form = page.getByRole("form");
  const bookings = page.getByRole("region", { name: "Your bookings" }).getByRole("listitem");
  await book(page, "B 204", "10:00", "1 hour");
  await expect(form.getByRole("status")).toContainText("Room booked");
  await expect(bookings.filter({ hasText: "10:00 to 11:00" })).toContainText("B 204");
  await expect(bookings.filter({ hasText: "10:00 to 11:00" })).toContainText("pending");

  // Hold the API's answer back so the optimistic row can be seen before it is rolled back.
  await page.route("**/api/bookings", async (route) => {
    if (route.request().method() === "POST") await new Promise((done) => setTimeout(done, 500));
    await route.continue();
  });
  await book(page, "B 204", "09:00", "2 hours");
  await expect(bookings.filter({ hasText: "09:00 to 11:00" })).toContainText("Saving");
  await expect(form.getByRole("alert")).toContainText("Time slot overlaps with an existing booking");
  await expect(bookings).toHaveCount(1);
});

test("a new student signs up and books, and staff confirm it", async ({ page, browser }) => {
  await page.goto("/signup");
  await page.getByLabel("Username").fill("sara.k");
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await book(page, "A 101", "14:00", "1 hour");
  await expect(page.getByRole("form").getByRole("status")).toContainText("Room booked");

  const staff = await (await browser.newContext()).newPage();
  await staff.goto("/login");
  await logIn(staff, "staff1");
  await expect(staff).toHaveURL(/\/staff/);
  const row = staff.getByRole("listitem").filter({ hasText: "sara.k" });
  await row.getByRole("button", { name: "Confirm" }).click();
  await expect(row).toContainText("confirmed");
});

test("a student cannot open the staff area or use its route handlers", async ({ page }) => {
  const statuses = async () => [
    (await page.request.get("/api/staff/bookings")).status(),
    (await page.request.patch("/api/staff/bookings/1/status", { data: { status: "confirmed" } })).status(),
  ];
  expect(await statuses()).toEqual([401, 401]);
  await page.goto("/login");
  await logIn(page, "student1");
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/forbidden/);
  expect(await statuses()).toEqual([403, 403]);
});
