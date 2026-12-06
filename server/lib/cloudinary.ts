import { v2 as cloudinary } from "cloudinary";

export function getCloudinary() {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { instance: cloudinary, cloudName, apiKey, apiSecret };
}

export function createCloudinarySignature(folder = "suman-portfolio") {
  const cld = getCloudinary();
  if (!cld) return null;

  const timestamp = Math.round(Date.now() / 1000);
  const signature = cld.instance.utils.api_sign_request(
    { folder, timestamp },
    cld.apiSecret
  );

  return {
    signature,
    timestamp,
    folder,
    apiKey: cld.apiKey,
    cloudName: cld.cloudName,
  };
}
