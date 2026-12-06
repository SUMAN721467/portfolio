import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchActiveCategories, fetchPublishedProjects } from "@/lib/data/publicQueries";
import { DEFAULT_CATEGORIES, DEFAULT_PROJECTS } from "@/lib/data/defaults";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { PortfolioExplorer } from "@/components/portfolio/PortfolioExplorer";
import { Reveal } from "@/components/motion/Reveal";
import type { Category, Project } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function WorkPage() {
  const [searchParams] = useSearchParams();
  const configured = isSupabaseConfigured();
  const [projects, setProjects] = useState<Project[]>(
    configured ? [] : DEFAULT_PROJECTS
  );
  const [categories, setCategories] = useState<Category[]>(
    configured ? [] : DEFAULT_CATEGORIES
  );
  const [loading, setLoading] = useState<boolean>(configured);
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(
    "Work | Suman Samanta",
    "Explore selected cinematography, photography, commercial videos, event coverage and editing work by Suman Samanta."
  );

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void Promise.all([fetchPublishedProjects(), fetchActiveCategories()])
      .then(([p, c]) => {
        if (cancelled) return;
        setProjects(p);
        setCategories(c);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load portfolio categories and projects from Supabase."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configured]);

  const catParam = searchParams.get("category");
  const initialCategory =
    catParam && categories.some((c) => c.slug === catParam) ? catParam : "all";

  return (
    <div className="bg-transparent pb-16 pt-24 sm:pb-24 sm:pt-28 lg:pb-28 lg:pt-32">
      <div className="editorial-container">
        <Reveal>
          <p className="editorial-label">Portfolio</p>
          <h1 className="mt-2 font-serif text-3xl font-normal leading-[1.08] text-text-primary sm:mt-3 sm:text-5xl lg:text-6xl">
            Selected Works
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary sm:mt-4 sm:text-base">
            Curated frames and films across cinematography, still photography, commercial production, live event coverage and editorial post-production.
          </p>
        </Reveal>

        <div className="mt-8 sm:mt-10">
          {error ? (
            <div className="border border-red-900 bg-red-950/30 p-5 text-sm text-red-300">
              <p className="font-medium">Unable to load live portfolio data from Supabase</p>
              <p className="mt-1 text-xs text-red-300/80">{error}</p>
            </div>
          ) : loading ? (
            <div className="border border-border bg-bg-card p-10 text-center text-sm text-text-secondary">
              Loading portfolio from Supabase...
            </div>
          ) : (
            <PortfolioExplorer
              projects={projects}
              categories={categories}
              initialCategory={initialCategory}
            />
          )}
        </div>
      </div>
    </div>
  );
}
