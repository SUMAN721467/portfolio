import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Film } from "lucide-react";
import type { Project } from "@/types/database";
import { formatYear } from "@/lib/utils";
import { resolveMediaUrl } from "@/lib/heroAsset";

interface ProjectCardProps {
  project: Project;
  priority?: boolean;
}

export function ProjectCard({ project, priority = false }: ProjectCardProps) {
  const year = formatYear(project.project_date);
  const categoryName = project.category?.name ?? "Portfolio";
  const hasExplicitAspect =
    project.cover_image_width > 0 && project.cover_image_height > 0;
  const aspectRatio = hasExplicitAspect
    ? `${project.cover_image_width} / ${project.cover_image_height}`
    : undefined;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.12, margin: "-16px 0px -48px 0px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="group mb-3.5 break-inside-avoid sm:mb-5"
    >
      <Link
        to={`/work/${project.slug}`}
        className="relative block rounded-xl border border-accent/35 bg-bg-card p-[3px] shadow-[0_10px_26px_rgba(0,0,0,0.45)] transition-all duration-300 ease-cinematic hover:z-20 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-accent hover:shadow-[0_18px_40px_rgba(0,0,0,0.65)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent sm:p-1"
      >
        <div
          className="relative w-full overflow-hidden rounded-[9px] bg-bg-secondary"
          style={aspectRatio ? { aspectRatio } : undefined}
        >
          <img
            src={resolveMediaUrl(project.cover_image_url, 1000)}
            alt={project.title}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className={`block w-full transition-transform duration-700 ease-cinematic group-hover:scale-[1.04] ${
              hasExplicitAspect ? "h-full object-cover object-top" : "h-auto"
            }`}
          />

          {project.is_featured ? (
            <span className="absolute left-2 top-2 rounded-md border border-accent/50 bg-bg-primary/80 px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.18em] text-accent backdrop-blur-sm sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
              Featured
            </span>
          ) : null}

          {project.work_type === "video" ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-accent/50 bg-bg-primary/80 px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.18em] text-accent backdrop-blur-sm sm:right-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
              <Film className="h-2.5 w-2.5" />
              Video
            </span>
          ) : null}

          <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-bg-primary/95 via-bg-primary/45 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:flex lg:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                {categoryName}
              </span>
              {year ? (
                <span className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  {year}
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-end justify-between gap-3">
              <h3 className="font-serif text-lg leading-snug text-text-primary lg:text-xl">
                {project.title}
              </h3>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" />
            </div>
          </div>
        </div>

        <div className="px-1 pb-0.5 pt-2.5 md:hidden">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate font-label text-[9px] uppercase tracking-[0.16em] text-accent">
              {categoryName}
            </span>
            {year ? (
              <span className="shrink-0 font-label text-[9px] uppercase tracking-[0.16em] text-text-secondary">
                {year}
              </span>
            ) : null}
          </div>
          <h3 className="mt-1 line-clamp-2 font-serif text-base leading-snug text-text-primary sm:text-lg">
            {project.title}
          </h3>
        </div>
      </Link>
    </motion.article>
  );
}
