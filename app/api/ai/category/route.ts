import { NextResponse } from "next/server";

// POST /api/ai/category -> given an expense description (and optionally
// OCR'd receipt text), ask OpenAI (lib/ai/openai.ts) to pick the closest
// Category enum value.
//
// Planned for Week 4.

export async function POST() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
