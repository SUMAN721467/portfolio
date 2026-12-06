import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { fetchActiveServices, fetchPublishedProjects } from "@/lib/data/publicQueries";
import { DEFAULT_PROJECTS, DEFAULT_SERVICES } from "@/lib/data/defaults";
import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/Button";
import { resolveMediaUrl } from "@/lib/heroAsset";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { Project, Service } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function ServicesPage() {
  const configured = isSupabaseConfigured();
  const [services, setServices] = useState<Service[]>(
    configured ? [] : DEFAULT_SERVICES
  );
  const [projects, setProjects] = useState<Project[]>(
    configured ? [] : DEFAULT_PROJECTS
  );

  useDocumentTitle(
    "Services | Suman Samanta",
    "Photography, cinematography, commercial video production, event & wedding coverage, social media content and video editing & color grading across India."
  );

  useEffect(() => {
    if (!configured) return;
    void Promise.allSettled([fetchActiveServices(), fetchPublishedProjects()]).then(
      ([sRes, pRes]) => {
        if (sRes.status === "fulfilled") setServices(sRes.value);
        if (pRes.status === "fulfilled") setProjects(pRes.value);
      }
    );
  }, [configured]);

  const projectById = new Map(projects.map((p) => [p.id, p]));

  return (
    <div className="bg-transparent pb-14 pt-24 lg:pb-20 lg:pt-28">
      <div className="editorial-container">
        <Reveal>
          <p className="editorial-label">Capabilities</p>
          <h1 className="mt-2 font-serif text-3xl font-normal leading-[1.08] text-text-primary sm:mt-3 sm:text-5xl lg:text-6xl">
            Services &amp; Production
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary sm:mt-4 sm:text-base">
            Available for brands, event organizers, production houses, wedding clients, music artists and individual creators across India.
          </p>
        </Reveal>

        <div className="mt-10 space-y-8 lg:space-y-10">
          {services.map((service, index) => {
            const related = service.related_project_ids
              .map((id) => projectById.get(id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));

            return (
              <Reveal key={service.id} delay={0.04}>
                <section
                  id={service.slug}
                  className="group grid gap-10 border border-border bg-bg-card p-6 transition-all duration-300 ease-cinematic hover:border-accent/60 sm:p-10 lg:grid-cols-12 lg:items-center"
                >
                  <div
                    className={
                      index % 2 === 1
                        ? "lg:order-2 lg:col-span-5"
                        : "lg:col-span-5"
                    }
                  >
                    <div className="rounded-xl border border-accent/35 bg-bg-card p-1 shadow-[0_12px_30px_rgba(0,0,0,0.5)] transition-colors duration-300 group-hover:border-accent/80">
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[9px] bg-bg-secondary">
                        <img
                          src={resolveMediaUrl(service.cover_image_url, 1200)}
                          alt={service.title}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-700 ease-cinematic group-hover:scale-[1.05]"
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    className={
                      index % 2 === 1
                        ? "lg:order-1 lg:col-span-7"
                        : "lg:col-span-7"
                    }
                  >
                    <p className="editorial-label">0{index + 1}</p>
                    <h2 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
                      {service.title}
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">
                      {service.description || service.short_description}
                    </p>

                    {service.deliverables.length > 0 ? (
                      <div className="mt-6 border-t border-border pt-6">
                        <p className="font-label text-[11px] uppercase tracking-[0.2em] text-accent">
                          Key Deliverables
                        </p>
                        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {service.deliverables.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-sm text-text-primary"
                            >
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {related.length > 0 ? (
                      <div className="mt-6 flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-label uppercase tracking-[0.18em] text-text-secondary">
                          Related Work:
                        </span>
                        {related.map((proj) => (
                          <Link
                            key={proj.id}
                            to={`/work/${proj.slug}`}
                            className="border border-border px-3 py-1.5 text-text-primary transition-colors hover:border-accent hover:text-accent"
                          >
                            {proj.title}
                          </Link>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-8 flex flex-wrap gap-4">
                      <LinkButton
                        href={`/contact?type=${encodeURIComponent(service.title)}`}
                        variant="primary"
                        size="md"
                      >
                        Enquire About {service.title}
                        <ArrowRight className="h-4 w-4" />
                      </LinkButton>
                      <LinkButton href="/work" variant="outline" size="md">
                        View Portfolio
                      </LinkButton>
                    </div>
                  </div>
                </section>
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}
