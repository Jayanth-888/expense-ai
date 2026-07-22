import { NextResponse } from "next/server";

// GET /api/dashboard -> aggregate numbers for the dashboard charts:
// spend by category, spend over time, budget vs. actual. Likely cached
// in Redis (lib/redis.ts) since it's read-heavy and recomputation is not
// cheap once the user has months of expenses.
//
// Planned for Week 2 (basic aggregates) and Week 6 (Redis caching).

export async function GET() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
