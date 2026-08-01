import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "@/lib/redis";

// 20 categorization requests per user per minute — generous for normal use
// (roughly one call per expense saved), tight enough to stop runaway retries
// or abuse from burning through the OpenAI quota.
export const categoryRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "1 m"),
  prefix: "ratelimit:ai-category",
  analytics: true,
});