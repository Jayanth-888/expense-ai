import { ImageAnnotatorClient } from "@google-cloud/vision";

let client: ImageAnnotatorClient | null = null;

function getClient(): ImageAnnotatorClient {
  if (client) return client;

  // Supports either a path to a service-account JSON file
  // (GOOGLE_APPLICATION_CREDENTIALS) or inline base64 JSON
  // (GOOGLE_VISION_CREDENTIALS_BASE64) for platforms like Vercel
  // where writing a file to disk isn't convenient.
  const inlineCreds = process.env.GOOGLE_VISION_CREDENTIALS_BASE64;

  client = new ImageAnnotatorClient(
    inlineCreds
      ? { credentials: JSON.parse(Buffer.from(inlineCreds, "base64").toString("utf-8")) }
      : undefined
  );
  return client;
}

export function isVisionConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.GOOGLE_VISION_CREDENTIALS_BASE64
  );
}

export async function runVisionOcr(imageUrl: string): Promise<string> {
  const [result] = await getClient().textDetection(imageUrl);
  const detections = result.textAnnotations;
  if (!detections || detections.length === 0) {
    throw new Error("Vision API returned no text");
  }
  // The first annotation contains the full concatenated text block.
  return detections[0].description ?? "";
}