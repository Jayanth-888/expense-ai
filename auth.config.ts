import type { NextAuthConfig } from "next-auth";

// Split-config pattern: this file is Edge-safe (no Prisma), used by
// middleware.ts. lib/auth.ts adds the Node-only pieces on top of this.
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isProtectedRoute = nextUrl.pathname.startsWith("/dashboard");
      if (isProtectedRoute) {
        return isLoggedIn;
      }
      return true;
    },
  },
  providers: [],
} satisfies NextAuthConfig;