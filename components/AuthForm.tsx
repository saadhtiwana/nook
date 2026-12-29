"use client";

import { getSession, signIn } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { request } from "@/lib/client";
import { HOME } from "@/lib/roles";
import { Alert } from "./Alert";

const copy = {
  login: { title: "Log in", intro: "See your bookings or reserve a room.", action: "Log in", busy: "Logging in", other: "New to Nook?", href: "/signup", link: "Create an account" },
  signup: { title: "Create your account", intro: "Book study rooms anywhere on campus.", action: "Create account", busy: "Creating account", other: "Already have an account?", href: "/login", link: "Log in" },
};

/** Only paths on this site are followed after login. */
function safePath(target?: string) {
  if (!target) return null;
  const url = new URL(target, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search : null;
}

export function AuthForm({ mode, callbackUrl }: { mode: "login" | "signup"; callbackUrl?: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const text = copy[mode];
  const isSignup = mode === "signup";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setPending(true);
    setError("");
    try {
      if (isSignup) await request("/api/register", "POST", { username, password });
      const result = await signIn("credentials", { username, password, redirect: false });
      if (!result?.ok) {
        throw new Error(
          result?.error === "CredentialsSignin"
            ? "That username and password do not match."
            : "The booking service is not responding. Try again in a moment.",
        );
      }
      const session = await getSession();
      window.location.assign(safePath(callbackUrl) ?? HOME[session?.user.role ?? "student"]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex items-center px-4 py-12 sm:px-8">
        <div className="rise mx-auto w-full max-w-sm">
          <h1 className="text-3xl">{text.title}</h1>
          <p className="mt-2 text-slate">{text.intro}</p>
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block text-sm font-medium">
              Username
              <input
                name="username"
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                {...(isSignup && { minLength: 3, maxLength: 30, pattern: "[A-Za-z0-9._\\-]+", title: "Letters, numbers, dots and dashes" })}
                className="field"
              />
            </label>
            <div>
              <label className="block text-sm font-medium">
                Password
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  {...(isSignup && { minLength: 8, maxLength: 100, "aria-describedby": "password-hint" })}
                  className="field"
                />
              </label>
              {isSignup && (
                <p id="password-hint" className="mt-1.5 text-sm text-slate">
                  At least 8 characters.
                </p>
              )}
            </div>
            {error && <Alert>{error}</Alert>}
            <button className="button w-full" disabled={pending} aria-busy={pending}>
              {pending ? text.busy : text.action}
            </button>
          </form>
          <p className="mt-6 text-[0.9375rem] text-slate">
            {text.other}{" "}
            <Link href={{ pathname: text.href, query: callbackUrl ? { callbackUrl } : {} }} className="link">
              {text.link}
            </Link>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-mist p-12 max-lg:hidden">
        <Image src="/study-room.webp" alt="" width={1400} height={1167} priority sizes="50vw" className="w-full max-w-2xl" />
      </div>
    </div>
  );
}
