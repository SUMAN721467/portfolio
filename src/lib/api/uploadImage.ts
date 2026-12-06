import { adminFetch } from "@/lib/api/adminFetch";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export interface UploadedImageResult {
  url: string;
  width: number;
  height: number;
}

const MAX_SERVER_PROXY_BYTES = 4 * 1024 * 1024; // 4 MB safety margin for Vercel serverless functions
const MAX_UPLOAD_DIMENSION = 2400;
const COMPRESS_THRESHOLD_BYTES = 450 * 1024;

export function measureImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 1600;
      const height = img.naturalHeight || 1000;
      URL.revokeObjectURL(objectUrl);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: 1600, height: 1000 });
    };
    img.src = objectUrl;
  });
}

async function optimizeImageForWeb(
  file: File
): Promise<{ file: File; width: number; height: number }> {
  const originalDims = await measureImageDimensions(file);

  const needsResize =
    originalDims.width > MAX_UPLOAD_DIMENSION ||
    originalDims.height > MAX_UPLOAD_DIMENSION;
  const shouldCompress = needsResize || file.size > COMPRESS_THRESHOLD_BYTES;

  if (!shouldCompress || typeof document === "undefined") {
    return { file, ...originalDims };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const naturalW = img.naturalWidth || originalDims.width;
      const naturalH = img.naturalHeight || originalDims.height;
      const scale = Math.min(
        1,
        MAX_UPLOAD_DIMENSION / Math.max(naturalW, naturalH)
      );
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ file, width: naturalW, height: naturalH });
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (!blob || (!needsResize && blob.size >= file.size)) {
            resolve({ file, width: naturalW, height: naturalH });
            return;
          }
          const webpName = `${file.name.replace(/\.[^.]+$/, "") || "image"}.webp`;
          const optimized = new File([blob], webpName, {
            type: "image/webp",
            lastModified: Date.now(),
          });
          resolve({ file: optimized, width: targetW, height: targetH });
        },
        "image/webp",
        0.88
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ file, ...originalDims });
    };

    img.src = objectUrl;
  });
}

async function uploadFileDirectOrProxy(
  file: File,
  contentType: string
): Promise<string> {
  if (isSupabaseConfigured()) {
    const signRes = await adminFetch("/api/admin/upload-url", {
      method: "POST",
      body: JSON.stringify({
        filename: file.name,
        contentType,
      }),
    });

    if (signRes.ok) {
      const signData = (await signRes.json().catch(() => ({}))) as {
        path?: string;
        token?: string;
        publicUrl?: string;
      };

      if (signData.path && signData.token && signData.publicUrl) {
        const supabase = getSupabaseBrowserClient();
        const { error: putError } = await supabase.storage
          .from("portfolio-media")
          .uploadToSignedUrl(signData.path, signData.token, file, {
            contentType,
            cacheControl: "31536000",
          });

        if (!putError) {
          return signData.publicUrl;
        }

        if (file.size > MAX_SERVER_PROXY_BYTES) {
          throw new Error(putError.message);
        }
      }
    }
  }

  if (file.size > MAX_SERVER_PROXY_BYTES) {
    throw new Error(
      "File exceeds 4 MB proxy upload limit. Ensure Supabase Storage signed upload is enabled."
    );
  }

  const res = await adminFetch(
    `/api/admin/upload?filename=${encodeURIComponent(file.name)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": contentType,
      },
      body: file,
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };

  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Failed to upload file to Supabase Storage.");
  }

  return data.url;
}

export async function uploadImageToSupabase(
  file: File
): Promise<UploadedImageResult> {
  const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"];
  if (!allowed.includes(file.type)) {
    throw new Error(
      `Unsupported image format (${file.type || file.name}). Use JPG, PNG, WebP, or AVIF.`
    );
  }

  const optimized = await optimizeImageForWeb(file);
  const url = await uploadFileDirectOrProxy(
    optimized.file,
    optimized.file.type || "image/jpeg"
  );

  return {
    url,
    width: optimized.width,
    height: optimized.height,
  };
}

export async function uploadPdfToSupabase(file: File): Promise<string> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new Error("Please select a valid PDF file for your CV.");
  }

  return uploadFileDirectOrProxy(file, "application/pdf");
}
