import { DefaultSession } from "next-auth";

// By default Auth.js's Session type only exposes name/email/image on
// session.user. Every API route in this app needs the DB user id (to scope
// Prisma queries to the signed-in user), so we extend the type here rather
// than casting `session.user.id` everywhere.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
