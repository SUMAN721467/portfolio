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
            cacheControl: "3600",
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

  const [{ width, height }, url] = await Promise.all([
    measureImageDimensions(file),
    uploadFileDirectOrProxy(file, file.type || "image/jpeg"),
  ]);

  return {
    url,
    width,
    height,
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
