import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Volume2,
  VolumeX,
  Film,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from "lucide-react";
import type { ShowReel } from "@/types/database";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { extractYouTubeId } from "@/lib/utils";

function sendYouTubeCommand(
  iframe: HTMLIFrameElement | null | undefined,
  func: string,
  args: unknown[] = []
) {
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(
    JSON.stringify({ event: "command", func, args }),
    "*"
  );
}

interface ReelCardProps {
  reel: ShowReel;
  itemKey: string;
  sectionInView: boolean;
  scrollerEl: HTMLDivElement | null;
  origin: string;
  isUnmuted: boolean;
  wasDragged: () => boolean;
  registerIframe: (key: string, el: HTMLIFrameElement | null) => void;
  onOpenBigScreen: (reel: ShowReel) => void;
  onToggleMute: (key: string) => void;
}

function ReelCard({
  reel,
  itemKey,
  sectionInView,
  scrollerEl,
  origin,
  isUnmuted,
  wasDragged,
  registerIframe,
  onOpenBigScreen,
  onToggleMute,
}: ReelCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const localIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [nearViewport, setNearViewport] = useState(false);

  const ytId = extractYouTubeId(reel.youtube_url);
  const poster =
    reel.poster_url ||
    (ytId
      ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
      : "/placeholders/frame-tall.svg");

  useEffect(() => {
    const card = cardRef.current;
    if (!card || !sectionInView) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setNearViewport(entry.isIntersecting);
        }
      },
      {
        root: scrollerEl,
        rootMargin: "0px 420px 0px 420px",
        threshold: 0.01,
      }
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, [sectionInView, scrollerEl]);

  const shouldMountPlayer = Boolean(ytId && sectionInView && nearViewport);
  const embedSrc = ytId
    ? `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1${
        origin ? `&origin=${encodeURIComponent(origin)}` : ""
      }`
    : "";

  return (
    <div
      ref={cardRef}
      className="relative w-[172px] shrink-0 rounded-xl border border-accent/35 bg-bg-card p-[3px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-all duration-300 ease-cinematic hover:z-30 hover:-translate-y-2.5 hover:scale-[1.06] hover:border-accent hover:shadow-[0_24px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(182,154,117,0.22)] sm:w-[196px] sm:p-1 lg:w-[216px]"
    >
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[9px] bg-bg-secondary">
        <img
          src={poster}
          alt={reel.title}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover"
        />

        {shouldMountPlayer ? (
          <iframe
            ref={(el) => {
              localIframeRef.current = el;
              registerIframe(itemKey, el);
            }}
            src={embedSrc}
            title={reel.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              const target = localIframeRef.current;
              if (!isUnmuted) {
                sendYouTubeCommand(target, "mute");
              }
              sendYouTubeCommand(target, "playVideo");
            }}
            className="pointer-events-none absolute inset-0 h-full w-full scale-[1.03] border-0"
          />
        ) : null}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg-primary/90 via-transparent to-bg-primary/25"
        />

        {ytId ? (
          <>
            <button
              type="button"
              onClick={() => {
                if (wasDragged()) return;
                onOpenBigScreen(reel);
              }}
              aria-label={`Watch ${reel.title} in big screen`}
              className="group absolute inset-0 z-10 flex flex-col justify-between p-3 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
            >
              <span className="inline-flex w-fit items-center gap-1 rounded-md border border-border/70 bg-bg-primary/70 px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.16em] text-text-secondary opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-2.5 w-2.5 text-accent" />
                Expand
              </span>
              <p className="line-clamp-2 pr-10 font-serif text-sm leading-snug text-text-primary sm:text-base">
                {reel.title}
              </p>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute(itemKey);
              }}
              aria-label={
                isUnmuted ? `Mute ${reel.title}` : `Unmute ${reel.title}`
              }
              className={`absolute bottom-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                isUnmuted
                  ? "border-accent bg-accent text-bg-primary"
                  : "border-accent/60 bg-bg-primary/85 text-accent hover:border-accent"
              }`}
            >
              {isUnmuted ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col justify-between p-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-bg-primary/80 px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.16em] text-text-secondary">
              <Film className="h-3 w-3 text-accent" />
              9:16 Reel
            </span>
            <p className="font-serif text-sm leading-snug text-text-primary sm:text-base">
              {reel.title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ShowReelsSection({ reels }: { reels: ShowReel[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollerEl, setScrollerEl] = useState<HTMLDivElement | null>(null);
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});
  const modalIframeRef = useRef<HTMLIFrameElement | null>(null);

  const [inView, setInView] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [unmutedKey, setUnmutedKey] = useState<string | null>(null);

  const [modalReel, setModalReel] = useState<ShowReel | null>(null);
  const [modalMuted, setModalMuted] = useState(true);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Ensure each track is strictly wider than desktop/ultrawide viewports
  const baseReels = useMemo(() => {
    if (reels.length === 0) return [];
    const repeated: ShowReel[] = [];
    while (repeated.length < 10) {
      repeated.push(...reels);
    }
    return repeated;
  }, [reels]);

  // Continuous seamless two-track infinite loop (forward & backward)
  useEffect(() => {
    if (!scrollerEl || !trackRef.current || baseReels.length === 0) return;

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      const loopWidth = trackRef.current?.offsetWidth ?? 0;
      if (loopWidth > 0 && scrollerEl.scrollWidth > scrollerEl.clientWidth) {
        if (
          autoScroll &&
          !isHovered &&
          !isDragging &&
          !modalReel &&
          unmutedKey === null
        ) {
          carry += (38 * dt) / 1000;
          if (carry >= 1) {
            const whole = Math.floor(carry);
            carry -= whole;
            scrollerEl.scrollLeft += whole;
          }
        }

        if (scrollerEl.scrollLeft >= loopWidth) {
          scrollerEl.scrollLeft -= loopWidth;
        } else if (scrollerEl.scrollLeft <= 0 && isDragging) {
          scrollerEl.scrollLeft += loopWidth;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [scrollerEl, baseReels.length, autoScroll, isHovered, isDragging, modalReel, unmutedKey]);

  useEffect(() => {
    if (!modalReel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalReel(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalReel]);

  if (reels.length === 0) return null;

  function registerIframe(key: string, el: HTMLIFrameElement | null) {
    iframeRefs.current[key] = el;
  }

  function toggleCardMute(itemKey: string) {
    if (unmutedKey === itemKey) {
      sendYouTubeCommand(iframeRefs.current[itemKey], "mute");
      setUnmutedKey(null);
      return;
    }

    if (unmutedKey) {
      sendYouTubeCommand(iframeRefs.current[unmutedKey], "mute");
    }

    const target = iframeRefs.current[itemKey];
    sendYouTubeCommand(target, "playVideo");
    sendYouTubeCommand(target, "unMute");
    sendYouTubeCommand(target, "setVolume", [100]);
    setUnmutedKey(itemKey);
  }

  function openBigScreen(reel: ShowReel) {
    if (unmutedKey) {
      sendYouTubeCommand(iframeRefs.current[unmutedKey], "mute");
      setUnmutedKey(null);
    }
    setModalMuted(true);
    setModalReel(reel);
  }

  function toggleModalMute() {
    const nextMuted = !modalMuted;
    setModalMuted(nextMuted);
    if (nextMuted) {
      sendYouTubeCommand(modalIframeRef.current, "mute");
    } else {
      sendYouTubeCommand(modalIframeRef.current, "playVideo");
      sendYouTubeCommand(modalIframeRef.current, "unMute");
      sendYouTubeCommand(modalIframeRef.current, "setVolume", [100]);
    }
  }

  function handleManualNudge(direction: "prev" | "next") {
    if (!scrollerEl) return;
    const loopWidth = trackRef.current?.offsetWidth ?? 0;
    const delta = direction === "next" ? 260 : -260;

    if (direction === "prev" && scrollerEl.scrollLeft < 260 && loopWidth > 0) {
      scrollerEl.scrollLeft += loopWidth;
    } else if (
      direction === "next" &&
      loopWidth > 0 &&
      scrollerEl.scrollLeft + 260 >= loopWidth
    ) {
      scrollerEl.scrollLeft -= loopWidth;
    }

    scrollerEl.scrollBy({ left: delta, behavior: "smooth" });
  }

  function onMouseDown(e: React.MouseEvent<HTMLDivElement>) {
    if (!scrollerEl) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: scrollerEl.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  }

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active || !scrollerEl) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 5) {
      dragStateRef.current.moved = true;
    }
    const loopWidth = trackRef.current?.offsetWidth ?? 0;
    let nextScroll = dragStateRef.current.startScrollLeft - dx;
    if (loopWidth > 0) {
      if (nextScroll < 0) {
        nextScroll += loopWidth;
        dragStateRef.current.startScrollLeft += loopWidth;
      } else if (nextScroll >= loopWidth) {
        nextScroll -= loopWidth;
        dragStateRef.current.startScrollLeft -= loopWidth;
      }
    }
    scrollerEl.scrollLeft = nextScroll;
  }

  function onMouseUpOrLeave() {
    dragStateRef.current.active = false;
    setIsDragging(false);
  }

  const modalYtId = modalReel ? extractYouTubeId(modalReel.youtube_url) : null;
  const modalEmbedSrc = modalYtId
    ? `https://www.youtube.com/embed/${modalYtId}?autoplay=1&mute=1&loop=1&playlist=${modalYtId}&controls=1&modestbranding=1&playsinline=1&rel=0&enablejsapi=1${
        origin ? `&origin=${encodeURIComponent(origin)}` : ""
      }`
    : "";

  return (
    <section
      ref={sectionRef}
      className="overflow-hidden border-b border-border bg-transparent py-10 sm:py-12 lg:py-14"
    >
      <div className="editorial-container">
        <Reveal>
          <SectionHeading
            eyebrow="Show Reels"
            title="Vertical Reels & Motion"
            description="9:16 reels — scroll freely or click any reel to watch in full screen."
            action={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleManualNudge("prev")}
                  aria-label="Scroll reels left"
                  className="inline-flex h-9 w-9 items-center justify-center border border-border bg-bg-card text-text-secondary transition-colors hover:border-accent hover:text-accent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoScroll((p) => !p)}
                  aria-label={autoScroll ? "Pause auto-scroll" : "Resume auto-scroll"}
                  className="inline-flex h-9 items-center gap-1.5 border border-border bg-bg-card px-3 font-label text-[10px] uppercase tracking-[0.18em] text-text-primary transition-colors hover:border-accent hover:text-accent"
                >
                  {autoScroll ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-accent" />
                      Auto
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-accent" />
                      Paused
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleManualNudge("next")}
                  aria-label="Scroll reels right"
                  className="inline-flex h-9 w-9 items-center justify-center border border-border bg-bg-card text-text-secondary transition-colors hover:border-accent hover:text-accent"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            }
          />
        </Reveal>
      </div>

      <div
        className="relative mt-3 sm:mt-4"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          onMouseUpOrLeave();
        }}
      >
        {/* Soft edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 bg-gradient-to-r from-bg-primary to-transparent sm:block lg:w-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 bg-gradient-to-l from-bg-primary to-transparent sm:block lg:w-20"
        />

        <div
          ref={setScrollerEl}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUpOrLeave}
          className="no-scrollbar flex overflow-x-auto py-9 select-none"
        >
          <div
            ref={trackRef}
            className="flex shrink-0 gap-3.5 pr-3.5 sm:gap-5 sm:pr-5"
          >
            {baseReels.map((reel, idx) => {
              const itemKey = `t1-${reel.id}-${idx}`;
              return (
                <ReelCard
                  key={itemKey}
                  reel={reel}
                  itemKey={itemKey}
                  sectionInView={inView}
                  scrollerEl={scrollerEl}
                  origin={origin}
                  isUnmuted={unmutedKey === itemKey}
                  wasDragged={() => dragStateRef.current.moved}
                  registerIframe={registerIframe}
                  onOpenBigScreen={openBigScreen}
                  onToggleMute={toggleCardMute}
                />
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="flex shrink-0 gap-3.5 pr-3.5 sm:gap-5 sm:pr-5"
          >
            {baseReels.map((reel, idx) => {
              const itemKey = `t2-${reel.id}-${idx}`;
              return (
                <ReelCard
                  key={itemKey}
                  reel={reel}
                  itemKey={itemKey}
                  sectionInView={inView}
                  scrollerEl={scrollerEl}
                  origin={origin}
                  isUnmuted={unmutedKey === itemKey}
                  wasDragged={() => dragStateRef.current.moved}
                  registerIframe={registerIframe}
                  onOpenBigScreen={openBigScreen}
                  onToggleMute={toggleCardMute}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Big Screen 9:16 Modal Player */}
      {typeof document !== "undefined" && modalReel && modalYtId
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={modalReel.title}
              onClick={() => setModalReel(null)}
              className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-bg-primary/95 p-4 backdrop-blur-md"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative my-auto flex w-full max-w-[400px] flex-col items-center gap-3"
              >
                <div className="flex w-full items-center justify-between gap-3">
                  <p className="truncate font-serif text-lg text-text-primary sm:text-xl">
                    {modalReel.title}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleModalMute}
                      aria-label={modalMuted ? "Unmute video" : "Mute video"}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        !modalMuted
                          ? "border-accent bg-accent text-bg-primary"
                          : "border-border bg-bg-card text-accent hover:border-accent"
                      }`}
                    >
                      {modalMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalReel(null)}
                      aria-label="Close big screen video"
                      className="flex h-9 w-9 items-center justify-center border border-border bg-bg-card text-text-primary transition-colors hover:border-accent hover:text-accent"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="w-full rounded-xl border border-accent/40 bg-bg-card p-1 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
                  <div className="relative aspect-[9/16] max-h-[78vh] w-full overflow-hidden rounded-[9px] bg-black">
                    <iframe
                      ref={modalIframeRef}
                      src={modalEmbedSrc}
                      title={modalReel.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                      onLoad={() => {
                        sendYouTubeCommand(modalIframeRef.current, "mute");
                        sendYouTubeCommand(modalIframeRef.current, "playVideo");
                      }}
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
