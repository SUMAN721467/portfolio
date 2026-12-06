import { adminFetch } from "@/lib/api/adminFetch";

export interface UploadedImageResult {
  url: string;
  width: number;
  height: number;
}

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

export async function uploadImageToSupabase(
  file: File
): Promise<UploadedImageResult> {
  const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"];
  if (!allowed.includes(file.type)) {
    throw new Error(
      `Unsupported image format (${file.type || file.name}). Use JPG, PNG, WebP, or AVIF.`
    );
  }

  const { width, height } = await measureImageDimensions(file);

  const res = await adminFetch(
    `/api/admin/upload?filename=${encodeURIComponent(file.name)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };

  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Failed to upload image to Supabase Storage.");
  }

  return {
    url: data.url,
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

  const res = await adminFetch(
    `/api/admin/upload?filename=${encodeURIComponent(file.name)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/pdf",
      },
      body: file,
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };

  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Failed to upload CV PDF to Supabase Storage.");
  }

  return data.url;
}
