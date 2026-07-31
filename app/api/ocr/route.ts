import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { isVisionConfigured, runVisionOcr } from "@/lib/ocr/vision";
import { runTesseractOcr } from "@/lib/ocr/tesseract";
import { parseReceiptText } from "@/lib/ocr/parse-receipt";

const ocrRequestSchema = z.object({
  imageUrl: z.string().url(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsedInput = ocrRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      { error: "imageUrl is required and must be a valid URL" },
      { status: 400 }
    );
  }

  const { imageUrl } = parsedInput.data;
  const engine = isVisionConfigured() ? "vision" : "tesseract";

  try {
    const rawText = await (engine === "vision"
      ? runVisionOcr(imageUrl)
      : runTesseractOcr(imageUrl));

    if (!rawText.trim()) {
      // OCR ran but found nothing readable — not a hard error,
      // the client should just fall back to manual entry.
      return NextResponse.json({
        success: false,
        reason: "no_text_detected",
        engine,
        data: null,
      });
    }

    const parsed = parseReceiptText(rawText);
    return NextResponse.json({ success: true, engine, data: parsed });
  } catch (err) {
    console.error("[OCR_ERROR]", engine, err);
    // Any OCR failure (bad image, API quota, network) should degrade
    // gracefully rather than block expense creation.
    return NextResponse.json({
      success: false,
      reason: "ocr_engine_failure",
      engine,
      data: null,
    });
  }
}