import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Uploads a receipt image buffer to Cloudinary and returns the hosted URL.
 * Stored under an `expenseai/receipts/{userId}` folder so files are
 * scoped per-user and easy to browse/clean up in the Cloudinary console.
 */
export async function uploadReceiptImage(
  buffer: Buffer,
  userId: string
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `expenseai/receipts/${userId}`,
        resource_type: "image",
        // Keep a reasonable cap — receipts don't need to be huge,
        // and this bounds OCR processing time downstream.
        transformation: [{ width: 2000, height: 2000, crop: "limit" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed with no result"));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
}

/**
 * Uploads a generated report PDF to Cloudinary and returns the hosted URL.
 * Uses resource_type "raw" — PDFs aren't images, and Cloudinary's image
 * pipeline (transformations, etc.) doesn't apply here.
 */
export async function uploadReportPdf(
  buffer: Buffer,
  userId: string
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `expenseai/reports/${userId}`,
        resource_type: "raw",
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary PDF upload failed with no result"));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
}

export default cloudinary;