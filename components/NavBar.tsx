"use client";

import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/roles";
import { Logo } from "./Logo";

const item = "font-medium whitespace-nowrap text-slate transition-colors hover:text-ink aria-[current=page]:text-ink";

const rooms = { href: "/resources", label: "Rooms" };
const LINKS: Record<Role | "visitor", { href: string; label: string }[]> = {
  visitor: [rooms, { href: "/dashboard", label: "Bookings" }],
  student: [rooms, { href: "/dashboard", label: "Bookings" }],
  staff: [rooms, { href: "/dashboard", label: "My bookings" }, { href: "/staff", label: "All bookings" }],
  admin: [rooms, { href: "/dashboard", label: "My bookings" }, { href: "/staff", label: "All bookings" }, { href: "/admin", label: "Manage" }],
};

export function NavBar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const links = LINKS[session?.user.role ?? "visitor"];

  return (
    <header className="border-b border-rule">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 px-4 text-[0.9375rem] sm:gap-x-8 sm:px-8">
        <span className="flex h-16 items-center">
          <Logo />
        </span>
        {/* More than two links do not fit beside the logo on a phone, so they get their own row. */}
        <div className={`flex items-center gap-5 sm:gap-8 ${links.length > 2 ? "max-sm:order-last max-sm:h-11 max-sm:w-full max-sm:justify-between max-sm:gap-3 max-sm:pb-2" : ""}`}>
          {links.map(({ href, label }) => (
            // Protected pages redirect visitors, so prefetching them logged out would cache the redirect.
            <Link key={href} href={href} prefetch={session ? undefined : false} aria-current={pathname.startsWith(href) ? "page" : undefined} className={item}>
              {label}
            </Link>
          ))}
        </div>
        {status !== "loading" && (
          <div className="fade ml-auto flex items-center gap-5">
            {session ? (
              <>
                <span className="max-w-40 truncate text-slate max-sm:hidden">{session.user.name}</span>
                <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={item}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" aria-current={pathname === "/login" ? "page" : undefined} className={item}>
                  Log in
                </Link>
                <Link href="/signup" className="button button-small max-sm:hidden">
                  Sign up
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
