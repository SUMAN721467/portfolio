import { useState } from "react";
import { Play } from "lucide-react";
import type { VideoSource } from "@/types/database";
import { optimizeImageUrl } from "@/lib/cloudinaryUrl";

interface SmartVideoPlayerProps {
  url: string;
  source: VideoSource | null;
  posterUrl?: string | null;
  title?: string;
  width?: number;
  height?: number;
}

function getYouTubeId(input: string): string | null {
  try {
    const parsed = new URL(input);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] ?? null;
    }
    if (parsed.pathname.includes("/embed/")) {
      return parsed.pathname.split("/embed/")[1]?.split("/")[0] ?? null;
    }
    if (parsed.pathname.includes("/shorts/")) {
      return parsed.pathname.split("/shorts/")[1]?.split("/")[0] ?? null;
    }
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}

function getVimeoId(input: string): string | null {
  try {
    const parsed = new URL(input);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    return last && /^\d+$/.test(last) ? last : null;
  } catch {
    return null;
  }
}

function resolveVideoSource(url: string, explicit: VideoSource | null): VideoSource {
  if (explicit) return explicit;
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
  if (url.includes("vimeo.com")) return "vimeo";
  return "cloudinary";
}

export function SmartVideoPlayer({
  url,
  source,
  posterUrl,
  title = "Project Video",
  width = 1600,
  height = 900,
}: SmartVideoPlayerProps) {
  const [activated, setActivated] = useState(false);
  const resolvedSource = resolveVideoSource(url, source);

  const ytId = resolvedSource === "youtube" ? getYouTubeId(url) : null;
  const vimeoId = resolvedSource === "vimeo" ? getVimeoId(url) : null;

  const fallbackPoster = posterUrl
    ? optimizeImageUrl(posterUrl, 1600)
    : ytId
      ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
      : "/placeholders/frame-wide.svg";

  const aspectRatio = `${width || 1600} / ${height || 900}`;

  return (
    <div className="rounded-xl border border-accent/35 bg-bg-card p-[3px] shadow-[0_12px_30px_rgba(0,0,0,0.5)] sm:p-1">
      <div
        className="relative w-full overflow-hidden rounded-[9px] bg-bg-primary"
        style={{ aspectRatio }}
      >
        {!activated ? (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={`Play ${title}`}
            className="group relative block h-full w-full text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            <img
              src={fallbackPoster}
              alt={title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-cinematic group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-bg-primary/45 transition-colors duration-300 group-hover:bg-bg-primary/30" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-accent bg-bg-primary/80 text-accent backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </span>
              <span className="font-label text-[11px] uppercase tracking-[0.22em] text-text-primary">
                Play {resolvedSource === "cloudinary" ? "Film" : resolvedSource}
              </span>
            </div>
          </button>
        ) : resolvedSource === "youtube" && ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?autoplay=1&playsinline=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : resolvedSource === "vimeo" && vimeoId ? (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&dnt=1`}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <video
            src={url}
            poster={fallbackPoster}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="h-full w-full bg-black object-contain"
          >
            Your browser does not support HTML5 video playback.
          </video>
        )}
      </div>
    </div>
  );
}
