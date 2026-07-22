import { NextResponse } from "next/server";

// POST /api/report -> aggregate a user's expenses for a given month,
// send the summary to OpenAI for natural-language insights, store the
// result in the AIReport model, optionally export a PDF to Cloudinary.
//
// Planned for Week 5.

export async function POST() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
