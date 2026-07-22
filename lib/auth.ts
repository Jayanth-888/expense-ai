import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

// Central Auth.js configuration, shared by:
// - app/api/auth/[...nextauth]/route.ts (the OAuth HTTP endpoints)
// - server components / route handlers that call auth() to read the session
// - middleware (added later) for route protection
//
// Google-only for now: the adapter still needs the Account/Session/
// VerificationToken tables (see prisma/schema.prisma) even though we're
// not using the Credentials provider.
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: {
    // Database sessions (via the Prisma adapter) rather than JWT, so we can
    // revoke sessions server-side and keep session rows in Postgres.
    strategy: "database",
  },
  pages: {
    signIn: "/login",
  },
});
