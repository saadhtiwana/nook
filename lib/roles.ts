export type Role = "student" | "staff" | "admin";

/** What people see. The API calls teachers "staff". */
export const ROLE_NAMES: Record<Role, string> = { student: "Student", staff: "Teacher", admin: "Admin" };

/** The page each role lands on after logging in. */
export const HOME: Record<Role, string> = { student: "/dashboard", staff: "/staff", admin: "/admin" };

export const EVERYONE: Role[] = ["student", "staff", "admin"];
/** Teachers and admins, who look after everyone's bookings. */
export const TEAM: Role[] = ["staff", "admin"];

/** The areas that need a role, and who may open them. */
export const AREAS: { path: RegExp; roles: Role[] }[] = [
  { path: /^\/dashboard(\/|$)/, roles: EVERYONE },
  { path: /^\/staff(\/|$)/, roles: TEAM },
  { path: /^\/admin(\/|$)/, roles: ["admin"] },
];
