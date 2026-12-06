import { optimizeImageUrl } from "@/lib/cloudinaryUrl";
import type { ProjectMedia } from "@/types/database";

const heroModules = import.meta.glob<string>("../assets/hero-image.*", {
  eager: true,
  import: "default",
});

const profileModules = import.meta.glob<string>("../assets/profile-photo.*", {
  eager: true,
  import: "default",
});

const bhubanModules = import.meta.glob<string>("../assets/Bhuban bam/*", {
  eager: true,
  import: "default",
});

const satinderModules = import.meta.glob<string>("../assets/Satinder Sartaj/*", {
  eager: true,
  import: "default",
});

const heroBannerImg =
  Object.values(heroModules)[0] ?? "/placeholders/hero.svg";

const profilePhotoImg =
  Object.values(profileModules)[0] ?? "/placeholders/portrait.svg";

const bhubanPhotos = Object.entries(bhubanModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, assetUrl]) => assetUrl);

const satinderPhotos = Object.entries(satinderModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, assetUrl]) => assetUrl);

export function resolveHeroImageUrl(url: string | null | undefined): string {
  if (
    !url ||
    url === "/placeholders/hero.svg" ||
    url === "/assets/hero-image.png" ||
    url === "src/assets/hero-image.png"
  ) {
    return heroBannerImg;
  }
  return optimizeImageUrl(url, 1920);
}

export function resolveProfileImageUrl(url: string | null | undefined): string {
  if (
    !url ||
    url === "/placeholders/portrait.svg" ||
    url === "/assets/profile-photo.jpg" ||
    url === "src/assets/profile-photo.jpg"
  ) {
    return profilePhotoImg;
  }
  return optimizeImageUrl(url, 1200);
}

export function resolveMediaUrl(
  url: string | null | undefined,
  width = 1200
): string {
  if (!url) return "/placeholders/frame-landscape.svg";

  if (url.startsWith("/assets/bhuban-bam/")) {
    const index = Number(url.replace("/assets/bhuban-bam/", ""));
    const matched = bhubanPhotos[index];
    if (matched) return matched;
    return "/placeholders/frame-portrait.svg";
  }

  if (url.startsWith("/assets/satinder-sartaj/")) {
    const index = Number(url.replace("/assets/satinder-sartaj/", ""));
    const matched = satinderPhotos[index];
    if (matched) return matched;
    return "/placeholders/frame-portrait.svg";
  }

  if (url === "/assets/hero-image.png" || url === "/placeholders/hero.svg") {
    return heroBannerImg;
  }

  if (
    url === "/assets/profile-photo.jpg" ||
    url === "/placeholders/portrait.svg"
  ) {
    return profilePhotoImg;
  }

  return optimizeImageUrl(url, width);
}

export function getLocalProjectGallery(
  slug: string,
  projectId: string
): ProjectMedia[] {
  const now = "2026-12-01T00:00:00.000Z";

  if (slug === "bhuban-bam-event-coverage" && bhubanPhotos.length > 0) {
    return bhubanPhotos.map((_, idx) => ({
      id: `local-bhuban-${idx}`,
      project_id: projectId,
      media_type: "image",
      section: "gallery",
      url: `/assets/bhuban-bam/${idx}`,
      cloudinary_public_id: null,
      video_source: null,
      poster_url: null,
      title: `Bhuban Bam — Frame 0${idx + 1}`,
      caption: "",
      alt_text: `Bhuban Bam event photography frame ${idx + 1}`,
      width: 0,
      height: 0,
      display_order: idx + 1,
      created_at: now,
      updated_at: now,
    }));
  }

  if (
    slug === "satinder-sartaj-musical-concert" &&
    satinderPhotos.length > 0
  ) {
    return satinderPhotos.map((_, idx) => ({
      id: `local-satinder-${idx}`,
      project_id: projectId,
      media_type: "image",
      section: "gallery",
      url: `/assets/satinder-sartaj/${idx}`,
      cloudinary_public_id: null,
      video_source: null,
      poster_url: null,
      title: `Satinder Sartaj Concert — Frame 0${idx + 1}`,
      caption: "",
      alt_text: `Satinder Sartaj musical concert photograph ${idx + 1}`,
      width: 0,
      height: 0,
      display_order: idx + 1,
      created_at: now,
      updated_at: now,
    }));
  }

  return [];
}
