import { NextResponse } from "next/server";

// POST /api/upload -> accept a receipt image (multipart/form-data),
// push it to Cloudinary via lib/cloudinary.ts, return the secure URL.
//
// Implemented alongside OCR (receipt upload flow), planned for Week 3.

export async function POST() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
