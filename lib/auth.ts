import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { apiFetch } from "./api";
import { logger } from "./logger";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Campus account",
      credentials: { username: {}, password: { type: "password" } },
      async authorize(credentials, req) {
        const correlationId = req.headers?.["x-correlation-id"];
        const log = logger.child({ correlationId });
        const res = await apiFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({ username: credentials?.username, password: credentials?.password }),
          correlationId,
          cache: "no-store",
        }).catch((err) => {
          log.error({ err }, "login failed: api unreachable");
          throw new Error("ApiUnavailable");
        });
        log.info({ status: res.status }, "login attempted");
        if (res.status >= 500) throw new Error("ApiUnavailable");
        if (!res.ok) return null;

        const body = await res.json();
        const { accessToken, user } = body.data ?? body;
        if (!accessToken || !user?.role) return null;
        return {
          id: String(user.id ?? user._id ?? user.username ?? credentials?.username),
          name: user.name ?? user.username ?? credentials?.username,
          role: user.role,
          accessToken,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    // Only the role reaches the browser. The access token stays in the encrypted cookie.
    session({ session, token }) {
      session.user.role = token.role;
      return session;
    },
  },
};
