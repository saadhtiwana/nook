"use client";

import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logo from "@/app/icon.svg";

const item = "font-medium whitespace-nowrap text-slate hover:text-ink aria-[current=page]:text-ink";

export function NavBar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const links = [
    { href: "/resources", label: "Rooms" },
    session?.user.role === "staff" ? { href: "/staff", label: "All bookings" } : { href: "/dashboard", label: "Bookings" },
  ];

  return (
    <header className="border-b border-rule">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center gap-5 px-4 text-[0.9375rem] sm:gap-8 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-2xl leading-none font-bold tracking-[-0.04em]">
          <Image src={logo} alt="" width={24} height={24} unoptimized />
          nook
        </Link>
        {links.map(({ href, label }) => (
          // Protected pages redirect, so prefetching them logged out would cache the redirect.
          <Link key={href} href={href} prefetch={false} aria-current={pathname.startsWith(href) ? "page" : undefined} className={item}>
            {label}
          </Link>
        ))}
        {status !== "loading" && (
          <div className="ml-auto flex items-center gap-5">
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
