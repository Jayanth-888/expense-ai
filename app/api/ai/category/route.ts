import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { auth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import { categoryRateLimit } from "@/lib/ai/rate-limit";
import { categorizeExpense, type CategorySuggestion } from "@/lib/ai/gemini";

const requestSchema = z.object({
  description: z.string().min(1).max(200),
  amount: z.number().optional(),
});

// A merchant's category rarely changes, so cache aggressively.
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function cacheKey(description: string): string {
  const normalized = description.trim().toLowerCase();
  const hash = crypto.createHash("sha1").update(normalized).digest("hex");
  return `ai:category:${hash}`;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { success } = await categoryRateLimit.limit(session.user.id);
  if (!success) {
    return NextResponse.json(
      { error: "Too many categorization requests. Try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { description, amount } = parsed.data;
  const key = cacheKey(description);

  // Cache read — a miss or Redis being unreachable both just fall through
  // to calling the model; caching is a speed/cost optimization, not a
  // dependency this route should ever fail on.
  try {
    const cached = await redis.get<CategorySuggestion>(key);
    if (cached) {
      return NextResponse.json({ ...cached, cached: true });
    }
  } catch (err) {
    console.error("[AI_CATEGORY_CACHE_READ_ERROR]", err);
  }

  const result = await categorizeExpense(description, amount);

  try {
    await redis.set(key, result, { ex: CACHE_TTL_SECONDS });
  } catch (err) {
    console.error("[AI_CATEGORY_CACHE_WRITE_ERROR]", err);
  }

  return NextResponse.json({ ...result, cached: false });
}