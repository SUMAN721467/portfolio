import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import type { Category, Project } from "@/types/database";
import { MasonryGallery } from "@/components/portfolio/MasonryGallery";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface PortfolioExplorerProps {
  projects: Project[];
  categories: Category[];
  initialCategory?: string;
}

const PAGE_SIZE = 9;

export function PortfolioExplorer({
  projects,
  categories,
  initialCategory = "all",
}: PortfolioExplorerProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setSelectedSlug(initialCategory);
    setVisibleCount(PAGE_SIZE);
  }, [initialCategory]);

  const filteredProjects = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesCategory =
        selectedSlug === "all" || project.category?.slug === selectedSlug;

      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;

      const haystack = [
        project.title,
        project.short_description,
        project.role,
        project.client_name,
        project.category?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [projects, selectedSlug, searchQuery]);

  const paginatedProjects = filteredProjects.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProjects.length;

  function handleSelectCategory(slug: string) {
    setSelectedSlug(slug);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:gap-6 sm:pb-8 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Portfolio categories"
          className="flex flex-wrap gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSlug === "all"}
            onClick={() => handleSelectCategory("all")}
            className={cn(
              "relative overflow-hidden border px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] transition-colors sm:px-4 sm:py-2 sm:text-[11px]",
              selectedSlug === "all"
                ? "border-accent text-bg-primary"
                : "border-border bg-bg-card text-text-secondary hover:border-accent/60 hover:text-text-primary"
            )}
          >
            {selectedSlug === "all" ? (
              <motion.span
                layoutId="work-category-pill"
                transition={{ type: "spring", stiffness: 360, damping: 30 }}
                className="absolute inset-0 bg-accent"
              />
            ) : null}
            <span className="relative z-10">All Work</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedSlug === cat.slug}
              onClick={() => handleSelectCategory(cat.slug)}
              className={cn(
                "relative overflow-hidden border px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] transition-colors sm:px-4 sm:py-2 sm:text-[11px]",
                selectedSlug === cat.slug
                  ? "border-accent text-bg-primary"
                  : "border-border bg-bg-card text-text-secondary hover:border-accent/60 hover:text-text-primary"
              )}
            >
              {selectedSlug === cat.slug ? (
                <motion.span
                  layoutId="work-category-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 bg-accent"
                />
              ) : null}
              <span className="relative z-10">{cat.name}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search projects..."
            aria-label="Search portfolio projects"
            className="w-full border border-border bg-bg-card py-2.5 pl-10 pr-9 text-sm text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-text-secondary">
        <span className="font-label uppercase tracking-[0.16em]">
          Showing {paginatedProjects.length} of {filteredProjects.length} projects
        </span>
      </div>

      <div className="mt-8">
        <MasonryGallery projects={paginatedProjects} />
      </div>

      {hasMore ? (
        <div className="mt-12 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          >
            Load More Work
          </Button>
        </div>
      ) : null}
    </div>
  );
}
