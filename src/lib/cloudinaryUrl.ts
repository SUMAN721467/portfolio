export function optimizeImageUrl(url: string, width = 1600): string {
  if (!url) return "/placeholders/frame-landscape.svg";
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/")) {
    return url.replace(
      "/image/upload/",
      `/image/upload/f_auto,q_auto,w_${width},c_limit/`
    );
  }
  return url;
}
