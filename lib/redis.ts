import { Redis } from "@upstash/redis";

// Upstash's REST-based client — works from serverless/edge functions
// without keeping a persistent TCP connection open. Used later for:
// - rate limiting the AI/OCR endpoints
// - caching dashboard aggregates so we don't recompute them on every load
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});
