import { createWorker } from "tesseract.js";

export async function runTesseractOcr(imageUrl: string): Promise<string> {
  const worker = await createWorker("eng");
  try {
    const {
      data: { text },
    } = await worker.recognize(imageUrl);
    return text;
  } finally {
    await worker.terminate();
  }
}