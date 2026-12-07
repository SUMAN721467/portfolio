import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from "lucide-react";
import { fetchPublishedProjectBySlug } from "@/lib/data/publicQueries";
import { SmartVideoPlayer } from "@/components/portfolio/SmartVideoPlayer";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import { LinkButton } from "@/components/ui/Button";
import { getLocalProjectGallery, resolveMediaUrl } from "@/lib/heroAsset";
import type { ProjectWithDetails } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<ProjectWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);

  const videos = project
    ? project.media.filter((m) => m.media_type === "video")
    : [];
  const dbGalleryImages = project
    ? project.media.filter(
        (m) => m.media_type === "image" && m.section === "gallery"
      )
    : [];
  const galleryImages = project
    ? dbGalleryImages.length > 0
      ? dbGalleryImages
      : getLocalProjectGallery(project.slug, project.id)
    : [];
  const btsMedia = project
    ? project.media.filter((m) => m.section === "bts")
    : [];
  const lightboxItems = [...galleryImages, ...videos];
  const totalLightboxItems = lightboxItems.length;

  useEffect(() => {
    if (lightboxIndex === null || totalLightboxItems === 0) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight" && totalLightboxItems > 1) {
        setSlideDirection(1);
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % totalLightboxItems
        );
      } else if (e.key === "ArrowLeft" && totalLightboxItems > 1) {
        setSlideDirection(-1);
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + totalLightboxItems) % totalLightboxItems
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, totalLightboxItems]);

  useDocumentTitle(
    project
      ? `${project.seo_title || project.title} | Suman Samanta`
      : "Project | Suman Samanta",
    project?.seo_description || project?.short_description
  );

  useEffect(() => {
    setLightboxIndex(null);
    if (!slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void fetchPublishedProjectBySlug(slug).then((data) => {
      setProject(data);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary text-sm text-text-secondary">
        Loading project...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg-primary px-6 text-center">
        <p className="editorial-label">Not Found</p>
        <h1 className="mt-3 font-serif text-4xl text-text-primary">
          Project Not Found
        </h1>
        <div className="mt-8">
          <LinkButton href="/work" variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Work
          </LinkButton>
        </div>
      </div>
    );
  }

  const activeLightboxItem =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] ?? null : null;

  return (
    <article className="bg-transparent pb-16 pt-20 lg:pb-24">
      <header className="relative overflow-hidden border-b border-border bg-bg-secondary">
        <img
          src={resolveMediaUrl(project.cover_image_url, 1920)}
          alt={project.title}
          className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-bg-primary/80 via-bg-primary/70 to-bg-primary"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-bg-primary/85 via-bg-primary/55 to-bg-primary/35"
        />

        <div className="editorial-container relative z-10 py-6 sm:py-8 lg:py-10">
          <Link
            to="/work"
            className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.2em] text-text-secondary transition-colors hover:text-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Work
          </Link>

          <div className="mt-5 max-w-3xl">
            <p className="editorial-label">
              {project.category?.name ?? "Portfolio"}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal leading-[1.1] text-text-primary sm:text-4xl lg:text-5xl">
              {project.title}
            </h1>
            {project.short_description ? (
              <p className="mt-2.5 max-w-2xl text-sm font-medium leading-relaxed text-text-primary/90 sm:text-base">
                {project.short_description}
              </p>
            ) : null}
            {project.full_description &&
            project.full_description.trim() !== project.short_description.trim() ? (
              <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-text-secondary sm:text-base">
                {project.full_description}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      {videos.length > 0 ? (
        <section className="editorial-container border-b border-border py-8 lg:py-10">
          <p className="editorial-label">Motion</p>
          <h2 className="mt-1.5 font-serif text-2xl text-text-primary sm:text-3xl">
            Film &amp; Video Playback
          </h2>
          <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start">
            {videos.map((video, videoIdx) => {
              const isVertical = video.height > video.width;
              return (
                <div
                  key={video.id}
                  className={
                    isVertical
                      ? "mx-auto w-full max-w-[360px] lg:col-span-4"
                      : "w-full lg:col-span-12"
                  }
                >
                  <SmartVideoPlayer
                    url={video.url}
                    source={video.video_source}
                    posterUrl={video.poster_url || project.cover_image_url}
                    title={video.title || project.title}
                    width={video.width}
                    height={video.height}
                  />
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    {video.caption ? (
                      <p className="text-xs text-text-secondary">{video.caption}</p>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(galleryImages.length + videoIdx)
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 border border-border px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.16em] text-text-secondary transition-colors hover:border-accent hover:text-accent"
                    >
                      <Maximize2 className="h-3 w-3" />
                      View in Carousel
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {galleryImages.length > 0 ? (
        <section className="editorial-container border-b border-border py-8 lg:py-10">
          <p className="editorial-label">Stills Gallery</p>
          <h2 className="mt-1.5 font-serif text-2xl text-text-primary sm:text-3xl">
            Frames &amp; Details
          </h2>
          <div className="mx-auto mt-5 max-w-[1040px] columns-2 gap-3 sm:gap-5 lg:columns-3">
            {galleryImages.map((item, idx) => {
              const hasDims = item.width > 0 && item.height > 0;
              const resolvedSrc = resolveMediaUrl(item.url, 1200);
              const alt = item.alt_text || item.title || project.title;
              return (
                <motion.figure
                  key={item.id}
                  initial={{ opacity: 0, y: 20, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: false, amount: 0.1 }}
                  transition={{
                    duration: 0.55,
                    delay: Math.min((idx % 6) * 0.05, 0.25),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="mb-3.5 break-inside-avoid rounded-xl border border-accent/35 bg-bg-card p-[3px] shadow-[0_10px_26px_rgba(0,0,0,0.45)] transition-colors duration-300 hover:border-accent/80 sm:mb-5 sm:p-1"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative block w-full overflow-hidden rounded-[9px] bg-bg-secondary text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    style={
                      hasDims
                        ? { aspectRatio: `${item.width} / ${item.height}` }
                        : undefined
                    }
                  >
                    <img
                      src={resolvedSrc}
                      alt={alt}
                      loading="lazy"
                      className={`block w-full transition-transform duration-500 ease-cinematic group-hover:scale-[1.03] ${
                        hasDims ? "h-full object-cover object-top" : "h-auto"
                      }`}
                    />
                  </button>
                </motion.figure>
              );
            })}
          </div>
        </section>
      ) : null}

      {project.bts_notes || btsMedia.length > 0 ? (
        <section className="editorial-container border-b border-border py-8 lg:py-10">
          <p className="editorial-label">Behind The Scenes</p>
          <h2 className="mt-2 font-serif text-3xl text-text-primary">
            Production Process
          </h2>
          {project.bts_notes ? (
            <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-text-secondary sm:text-base">
              {project.bts_notes}
            </p>
          ) : null}
          {btsMedia.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {btsMedia.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-accent/35 bg-bg-card p-[3px] shadow-[0_10px_26px_rgba(0,0,0,0.45)] sm:p-1"
                >
                  {item.media_type === "video" ? (
                    <SmartVideoPlayer
                      url={item.url}
                      source={item.video_source}
                      posterUrl={item.poster_url}
                      title={item.title || "Behind the scenes"}
                      width={item.width}
                      height={item.height}
                    />
                  ) : (
                    <div
                      className="relative w-full overflow-hidden rounded-[9px] bg-bg-secondary"
                      style={
                        item.width > 0 && item.height > 0
                          ? { aspectRatio: `${item.width} / ${item.height}` }
                          : undefined
                      }
                    >
                      <img
                        src={resolveMediaUrl(item.url, 1000)}
                        alt={item.alt_text || item.title || "Behind the scenes"}
                        loading="lazy"
                        className={`block w-full object-cover ${
                          item.width > 0 && item.height > 0 ? "h-full" : "h-auto"
                        }`}
                      />
                    </div>
                  )}
                  {item.caption ? (
                    <p className="border-t border-border p-4 text-xs text-text-secondary">
                      {item.caption}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {project.credits && project.credits.length > 0 ? (
        <section className="editorial-container border-b border-border py-8 lg:py-10">
          <p className="editorial-label">Credits</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {project.credits.map((credit, idx) => (
              <div
                key={`${credit.role}-${idx}`}
                className="border border-border bg-bg-card p-5"
              >
                <p className="font-label text-[11px] uppercase tracking-[0.18em] text-accent">
                  {credit.role}
                </p>
                <p className="mt-1.5 text-sm text-text-primary">{credit.name}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {project.related_projects.length > 0 ? (
        <section className="editorial-container border-b border-border py-8 lg:py-12">
          <p className="editorial-label">Continue Exploring</p>
          <h2 className="mt-1.5 font-serif text-2xl text-text-primary sm:text-3xl">
            Related Projects
          </h2>
          <div className="mx-auto mt-6 max-w-[1040px] columns-2 gap-3 sm:gap-5 lg:columns-3">
            {project.related_projects.map((rel) => (
              <ProjectCard key={rel.id} project={rel} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="editorial-container pt-10 text-center">
        <p className="editorial-label">Enquire</p>
        <h2 className="mx-auto mt-2.5 max-w-2xl font-serif text-2xl text-text-primary sm:text-4xl">
          Planning a similar production or visual campaign?
        </h2>
        <div className="mt-6 flex justify-center">
          <LinkButton href="/contact" variant="primary" size="lg">
            Discuss Your Project
            <ArrowRight className="h-4 w-4" />
          </LinkButton>
        </div>
      </section>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {activeLightboxItem ? (
                <motion.div
                  key="project-lightbox"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  role="dialog"
                  aria-modal="true"
                  aria-label={
                    activeLightboxItem.alt_text ||
                    activeLightboxItem.title ||
                    project.title
                  }
                  onClick={() => setLightboxIndex(null)}
                  className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-bg-primary/95 px-4 py-14 backdrop-blur-sm sm:p-12"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    aria-label="Close media viewer"
                    className="fixed right-4 top-4 z-30 border border-border bg-bg-card p-2.5 text-text-primary shadow-lg transition-colors hover:border-accent hover:text-accent sm:right-6 sm:top-6"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  {totalLightboxItems > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlideDirection(-1);
                          setLightboxIndex((prev) =>
                            prev === null
                              ? null
                              : (prev - 1 + totalLightboxItems) % totalLightboxItems
                          );
                        }}
                        aria-label="Previous photo or video"
                        className="fixed left-3 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-accent/50 bg-bg-card/90 text-text-primary shadow-lg backdrop-blur-sm transition-colors hover:border-accent hover:bg-accent hover:text-bg-primary sm:left-6 sm:h-12 sm:w-12"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlideDirection(1);
                          setLightboxIndex((prev) =>
                            prev === null ? null : (prev + 1) % totalLightboxItems
                          );
                        }}
                        aria-label="Next photo or video"
                        className="fixed right-3 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-accent/50 bg-bg-card/90 text-text-primary shadow-lg backdrop-blur-sm transition-colors hover:border-accent hover:bg-accent hover:text-bg-primary sm:right-6 sm:h-12 sm:w-12"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  ) : null}

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeLightboxItem.id}
                      initial={{ opacity: 0, x: slideDirection * 48, scale: 0.97 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: slideDirection * -48, scale: 0.97 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      onClick={(e) => e.stopPropagation()}
                      className="my-auto flex w-full max-w-5xl flex-col items-center justify-center px-10 sm:px-14"
                    >
                      {activeLightboxItem.media_type === "video" ? (
                        <div
                          className={
                            activeLightboxItem.height > activeLightboxItem.width
                              ? "w-full max-w-[360px]"
                              : "w-full max-w-4xl"
                          }
                        >
                          <SmartVideoPlayer
                            key={activeLightboxItem.id}
                            url={activeLightboxItem.url}
                            source={activeLightboxItem.video_source}
                            posterUrl={
                              activeLightboxItem.poster_url ||
                              project.cover_image_url
                            }
                            title={activeLightboxItem.title || project.title}
                            width={activeLightboxItem.width}
                            height={activeLightboxItem.height}
                          />
                        </div>
                      ) : (
                        <div className="rounded-xl border border-accent/40 bg-bg-card p-1 shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:p-1.5">
                          <img
                            src={resolveMediaUrl(activeLightboxItem.url, 1920)}
                            alt={
                              activeLightboxItem.alt_text ||
                              activeLightboxItem.title ||
                              project.title
                            }
                            className="max-h-[76vh] max-w-full rounded-[9px] object-contain"
                          />
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-center">
                        <span className="border border-accent/40 bg-bg-card/90 px-3 py-1 font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                          {(lightboxIndex ?? 0) + 1} / {totalLightboxItems} ·{" "}
                          {activeLightboxItem.media_type === "video"
                            ? "Video"
                            : "Photo"}
                        </span>
                        {activeLightboxItem.title ? (
                          <span className="text-xs text-text-secondary">
                            {activeLightboxItem.title}
                          </span>
                        ) : null}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </article>
  );
}
