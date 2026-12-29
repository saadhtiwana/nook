export type Role = "student" | "staff" | "admin";

/** What people see. The API calls teachers "staff". */
export const ROLE_NAMES: Record<Role, string> = { student: "Student", staff: "Teacher", admin: "Admin" };

/** The page each role lands on after logging in. */
export const HOME: Record<Role, string> = { student: "/dashboard", staff: "/staff", admin: "/admin" };

/** The areas that need a role, and who may open them. */
export const AREAS: { path: RegExp; roles: Role[] }[] = [
  { path: /^\/dashboard(\/|$)/, roles: ["student"] },
  { path: /^\/staff(\/|$)/, roles: ["staff"] },
  { path: /^\/admin(\/|$)/, roles: ["admin"] },
];
