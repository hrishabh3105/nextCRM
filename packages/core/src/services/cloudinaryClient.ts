import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from "cloudinary";
import { ApiError } from "../apiError";

export async function uploadImageToCloudinary(params: {
  fileBuffer: Buffer;
}): Promise<{ url: string }> {
  const { fileBuffer } = params;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    const missing: string[] = [];
    if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
    if (!apiKey) missing.push("CLOUDINARY_API_KEY");
    if (!apiSecret) missing.push("CLOUDINARY_API_SECRET");
    throw new ApiError(
      500,
      `Missing required Cloudinary environment variable(s): ${missing.join(", ")}`
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return new Promise<{ url: string }>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "nextcrm/template-headers",
        resource_type: "image",
      },
      (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
        if (error || !result?.secure_url) {
          const errMsg = error?.message || "No secure URL returned";
          return reject(new ApiError(502, `Cloudinary upload failed: ${errMsg}`));
        }
        resolve({ url: result.secure_url });
      }
    );

    uploadStream.on("error", (err: any) => {
      reject(new ApiError(502, `Cloudinary upload stream error: ${err?.message || "Stream error"}`));
    });

    uploadStream.end(fileBuffer);
  });
}
