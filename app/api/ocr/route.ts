import { NextResponse } from "next/server";

// POST /api/ocr -> given a receipt image URL (from /api/upload), run
// Tesseract.js text recognition and parse out amount/date/merchant.
//
// Planned for Week 3. Tesseract.js runs the recognition in-process (no
// external API key needed) — that's the tradeoff we picked over Google
// Vision: free, but noisier on low-quality photos.

export async function POST() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
