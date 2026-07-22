import { v2 as cloudinary } from "cloudinary";

// Configures the Cloudinary SDK once per server instance. Used by
// app/api/upload (receipt images) and later by the AI report generator
// (uploading the exported PDF).
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export { cloudinary };
