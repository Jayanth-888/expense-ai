import { handlers } from "@/lib/auth";

// Auth.js generates all the OAuth endpoints (signin, callback, signout,
// session, csrf, etc.) from this single catch-all route.
export const { GET, POST } = handlers;
