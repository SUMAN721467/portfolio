import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Film,
  Clapperboard,
  Scissors,
  MapPin,
  Languages,
} from "lucide-react";
import {
  fetchPublicProfile,
  fetchPublishedProjects,
  fetchSiteSettings,
  fetchVisibleExperience,
  fetchVisibleShowReels,
  fetchVisibleTestimonials,
  getCachedPublicProfile,
  getCachedPublishedProjects,
  getCachedSiteSettings,
  getCachedVisibleExperience,
  getCachedVisibleShowReels,
  getCachedVisibleTestimonials,
  selectFeaturedProjects,
} from "@/lib/data/publicQueries";
import {
  DEFAULT_EXPERIENCE,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SHOW_REELS,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/data/defaults";
import type {
  Experience,
  Profile,
  Project,
  ShowReel,
  SiteSettings,
  Testimonial,
} from "@/types/database";
import { HeroReveal, Reveal } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LinkButton } from "@/components/ui/Button";
import { MasonryGallery } from "@/components/portfolio/MasonryGallery";
import { ShowReelsSection } from "@/components/portfolio/ShowReelsSection";
import { resolveHeroImageUrl } from "@/lib/heroAsset";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

const HOMEPAGE_SERVICES = [
  {
    title: "Photography",
    description:
      "Editorial portraits, brand imagery and event photography composed with quiet restraint and natural light.",
    icon: Camera,
    href: "/services#photography",
  },
  {
    title: "Cinematography",
    description:
      "Intentional framing, movement and lighting for films, music artists, production houses and narratives.",
    icon: Film,
    href: "/services#cinematography",
  },
  {
    title: "Commercial Video Production",
    description:
      "Purposeful brand films and promotional storytelling engineered for businesses and organizations.",
    icon: Clapperboard,
    href: "/services#commercial-video-production",
  },
  {
    title: "Video Editing & Post-production",
    description:
      "Rhythmic assembly, narrative pacing, sound shaping and cohesive color grading in post.",
    icon: Scissors,
    href: "/services#video-editing-and-color-grading",
  },
];

const WHY_POINTS = [
  {
    title: "Disciplined Visual Storytelling",
    body: "Combining cinematography, still photography and editing under a single creative perspective ensures visual continuity from shoot to final master.",
  },
  {
    title: "Production & Set Experience",
    body: "Grounded in one year as a Cinematographer at Pentaomnia, LPU and an ongoing internship at Lovely Professional University beginning October 2026.",
  },
  {
    title: "End-to-End Post-Production",
    body: "From camera capture through editorial assembly and color grading, deliverables are shaped with attention to pacing, tone and clarity.",
  },
  {
    title: "Multilingual & Pan-India Availability",
    body: "Seamless creative communication in English, Hindi and Bengali, available for commissions and location shoots across India.",
  },
];

export function HomePage() {
  const configured = isSupabaseConfigured();
  const cachedSettings = getCachedSiteSettings();
  const cachedProfile = getCachedPublicProfile();
  const cachedProjects = getCachedPublishedProjects();
  const cachedExperience = getCachedVisibleExperience();
  const cachedReels = getCachedVisibleShowReels();
  const cachedTestimonials = getCachedVisibleTestimonials();

  const heroRef = useRef<HTMLElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroContentY = useTransform(heroProgress, [0, 1], [0, -34]);

  const [profile, setProfile] = useState<Profile>(cachedProfile ?? DEFAULT_PROFILE);
  const [settings, setSettings] = useState<SiteSettings>(
    cachedSettings ?? DEFAULT_SITE_SETTINGS
  );
  const [heroSettingsReady, setHeroSettingsReady] = useState(
    !configured || cachedSettings !== null
  );
  const [heroImageLoaded, setHeroImageLoaded] = useState(
    !configured || cachedSettings !== null
  );
  const [publishedProjects, setPublishedProjects] = useState<Project[]>(
    cachedProjects ?? (configured ? [] : DEFAULT_PROJECTS)
  );
  const [experience, setExperience] = useState<Experience[]>(
    cachedExperience ?? (configured ? [] : DEFAULT_EXPERIENCE)
  );
  const [showReels, setShowReels] = useState<ShowReel[]>(
    cachedReels ?? (configured ? [] : DEFAULT_SHOW_REELS)
  );
  const [testimonials, setTestimonials] = useState<Testimonial[]>(
    cachedTestimonials ?? []
  );

  const featuredProjects = useMemo(
    () => selectFeaturedProjects(publishedProjects, settings),
    [publishedProjects, settings]
  );

  useDocumentTitle(
    settings.default_seo_title ||
      "Suman Samanta — Cinematographer | Photographer | Video Editor",
    settings.default_seo_description
  );

  useEffect(() => {
    if (!configured) return;
    let active = true;

    void fetchSiteSettings().then((s) => {
      if (!active) return;
      setSettings(s);
      setHeroSettingsReady(true);
    });

    void fetchPublicProfile().then((p) => {
      if (active) setProfile(p);
    });

    void fetchVisibleExperience().then((exp) => {
      if (active) setExperience(exp);
    });

    void fetchVisibleShowReels().then((reels) => {
      if (active) setShowReels(reels);
    });

    void fetchVisibleTestimonials().then((test) => {
      if (active) setTestimonials(test);
    });

    void fetchPublishedProjects()
      .then((projects) => {
        if (active) setPublishedProjects(projects);
      })
      .catch((err) => {
        console.error("[Supabase] Failed to fetch featured projects:", err);
        if (active) setPublishedProjects([]);
      });

    return () => {
      active = false;
    };
  }, [configured]);

  useEffect(() => {
    if (heroSettingsReady && heroImgRef.current?.complete) {
      setHeroImageLoaded(true);
    }
  }, [heroSettingsReady, settings.hero_image_url, settings.hero_mobile_image_url]);

  return (
    <>
      <section
        ref={heroRef}
        className="relative flex min-h-[82svh] items-center justify-center overflow-hidden border-b border-border bg-bg-primary pt-20 sm:min-h-[90svh] lg:min-h-screen"
      >
        <div className="absolute inset-0">
          {heroSettingsReady ? (
            <picture
              className={`block h-full w-full transition-opacity duration-500 ${
                heroImageLoaded ? "opacity-100" : "opacity-0"
              }`}
            >
              {settings.hero_mobile_image_url ? (
                <source
                  media="(max-width: 767px)"
                  srcSet={resolveHeroImageUrl(settings.hero_mobile_image_url)}
                />
              ) : null}
              <img
                ref={heroImgRef}
                src={resolveHeroImageUrl(settings.hero_image_url)}
                alt={`${profile.full_name} — ${profile.professional_title}`}
                fetchPriority="high"
                decoding="async"
                onLoad={() => setHeroImageLoaded(true)}
                onError={() => setHeroImageLoaded(true)}
                className={
                  settings.hero_mobile_image_url
                    ? "h-full w-full object-cover object-center"
                    : "h-full w-full object-cover object-[72%_20%] sm:object-[65%_22%] lg:object-center"
                }
              />
            </picture>
          ) : null}
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-bg-primary/80 via-bg-primary/60 to-bg-primary"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(9,9,9,0.58)_0%,rgba(9,9,9,0.2)_65%,transparent_100%)]"
        />

        <motion.div
          style={{ y: heroContentY }}
          className="editorial-container relative z-10 py-16 text-center sm:py-24"
        >
          <HeroReveal delay={0.08}>
            <p className="editorial-label">
              {settings.hero_tagline || profile.professional_title}
            </p>
          </HeroReveal>

          <HeroReveal delay={0.18}>
            <h1 className="mx-auto mt-5 max-w-4xl font-serif text-4xl font-normal leading-[1.06] text-text-primary sm:text-6xl lg:text-7xl">
              {settings.hero_heading}
            </h1>
          </HeroReveal>

          <HeroReveal delay={0.28}>
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base lg:text-lg">
              {settings.hero_subtitle}
            </p>
          </HeroReveal>

          <HeroReveal delay={0.38}>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <LinkButton href="/work" variant="primary" size="lg">
                Explore My Work
                <ArrowRight className="h-4 w-4" />
              </LinkButton>
              <LinkButton href="/contact" variant="outline" size="lg">
                Contact Me
              </LinkButton>
            </div>
          </HeroReveal>

          <HeroReveal delay={0.46}>
            <div className="mt-10 inline-flex items-center gap-2.5 border border-border bg-bg-secondary/80 px-4 py-2 backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              <span className="font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary">
                {settings.availability_text}
              </span>
            </div>
          </HeroReveal>
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 7, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1.5 sm:flex"
        >
          <span className="h-6 w-px bg-gradient-to-b from-transparent via-accent/70 to-accent" />
        </motion.div>
      </section>

      <section className="border-b border-border bg-bg-secondary/35 py-10 backdrop-blur-[1px] sm:py-12 lg:py-14">
        <div className="editorial-container grid gap-8 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <p className="editorial-label">Introduction</p>
            <h2 className="mt-3 font-serif text-3xl font-normal leading-[1.15] text-text-primary sm:text-4xl">
              {profile.full_name}
            </h2>
            <p className="mt-3 font-label text-xs uppercase tracking-[0.18em] text-accent">
              {profile.professional_title}
            </p>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <p className="text-base leading-relaxed text-text-secondary sm:text-lg">
              {profile.bio}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-border pt-4 text-xs text-text-secondary">
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-accent" />
                <span className="font-label uppercase tracking-[0.16em]">
                  Languages: {profile.languages.join(" · ")}
                </span>
              </div>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 font-label uppercase tracking-[0.18em] text-accent transition-colors hover:text-text-primary"
              >
                Read Full Profile <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-b border-border bg-transparent py-10 sm:py-12 lg:py-14">
        <div className="editorial-container">
          <Reveal>
            <SectionHeading
              eyebrow="Selected Work"
              title="Visual Stories & Frames"
              description="A curated selection across cinematography, photography, commercial filmmaking and editorial post-production."
              action={
                <LinkButton href="/work" variant="outline" size="md">
                  View All Work
                  <ArrowRight className="h-4 w-4" />
                </LinkButton>
              }
            />
          </Reveal>

          <div className="mt-7 sm:mt-8">
            <MasonryGallery projects={featuredProjects} />
          </div>
        </div>
      </section>

      <ShowReelsSection reels={showReels} />

      <section className="border-b border-border bg-bg-secondary/35 py-10 backdrop-blur-[1px] sm:py-12 lg:py-14">
        <div className="editorial-container">
          <Reveal>
            <SectionHeading
              eyebrow="Services"
              title="Crafted Across Production & Post"
              description="Focused creative services tailored for brands, event organizers, production houses, wedding clients, music artists and creators."
              action={
                <LinkButton href="/services" variant="outline" size="md">
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </LinkButton>
              }
            />
          </Reveal>

          <div className="mt-7 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {HOMEPAGE_SERVICES.map((service, index) => {
              const Icon = service.icon;
              return (
                <Reveal key={service.title} delay={index * 0.08}>
                  <Link
                    to={service.href}
                    className="group flex h-full flex-col justify-between border border-border bg-bg-card p-5 transition-all duration-300 ease-cinematic hover:-translate-y-1 hover:border-accent/80 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)] sm:p-6"
                  >
                    <div>
                      <Icon className="h-5 w-5 text-accent transition-transform duration-300 group-hover:scale-110" />
                      <h3 className="mt-4 font-serif text-2xl font-normal text-text-primary transition-colors group-hover:text-accent">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                        {service.description}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.2em] text-accent">
                      Details{" "}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-transparent py-10 sm:py-12 lg:py-14">
        <div className="editorial-container">
          <Reveal>
            <SectionHeading
              eyebrow="Experience"
              title="Production Background"
              description="Hands-on experience across university productions, student creative leadership and freelance commissions."
            />
          </Reveal>

          <div className="mt-7 divide-y divide-border border-y border-border sm:mt-8">
            {experience.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 0.05}>
                <div className="grid gap-3 py-5 transition-all duration-300 ease-cinematic hover:bg-bg-secondary/45 hover:px-3 md:grid-cols-12 md:items-baseline md:gap-4">
                  <div className="md:col-span-4">
                    <p className="font-label text-xs uppercase tracking-[0.18em] text-accent">
                      {item.start_date}
                      {item.is_current
                        ? " — Present"
                        : item.end_date
                          ? ` — ${item.end_date}`
                          : ""}
                    </p>
                    {item.location ? (
                      <p className="mt-1 text-xs text-text-secondary">{item.location}</p>
                    ) : null}
                  </div>
                  <div className="md:col-span-4">
                    <h3 className="font-serif text-2xl text-text-primary">
                      {item.organization}
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary">
                      {item.designation}
                    </p>
                  </div>
                  <div className="md:col-span-4">
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-bg-secondary/35 py-10 backdrop-blur-[1px] sm:py-12 lg:py-14">
        <div className="editorial-container">
          <Reveal>
            <SectionHeading
              eyebrow="Why Work With Me"
              title="Approach & Collaboration"
            />
          </Reveal>

          <div className="mt-7 grid gap-4 sm:mt-8 sm:gap-5 md:grid-cols-2">
            {WHY_POINTS.map((point, index) => (
              <Reveal key={point.title} delay={index * 0.08}>
                <div className="h-full border border-border bg-bg-card p-5 transition-all duration-300 ease-cinematic hover:-translate-y-1 hover:border-accent/60 hover:shadow-[0_12px_30px_rgba(0,0,0,0.4)] sm:p-6">
                  <span className="font-label text-[11px] uppercase tracking-[0.22em] text-accent">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl text-text-primary">
                    {point.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                    {point.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {testimonials.length > 0 ? (
        <section className="border-b border-border bg-transparent py-10 sm:py-12 lg:py-14">
          <div className="editorial-container">
            <Reveal>
              <SectionHeading
                eyebrow="Client Perspectives"
                title="Words From Collaborators"
              />
            </Reveal>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t, idx) => (
                <Reveal key={t.id} delay={idx * 0.07}>
                  <div className="h-full border border-border bg-bg-card p-6 transition-all duration-300 ease-cinematic hover:-translate-y-1 hover:border-accent/60 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                    <p className="font-serif text-xl italic leading-relaxed text-text-primary">
                      &ldquo;{t.review}&rdquo;
                    </p>
                    <div className="mt-5 border-t border-border pt-3.5">
                      <p className="font-label text-xs uppercase tracking-[0.18em] text-accent">
                        {t.client_name}
                      </p>
                      {t.designation || t.organization ? (
                        <p className="mt-1 text-xs text-text-secondary">
                          {[t.designation, t.organization].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-transparent py-12 sm:py-16 lg:py-20">
        <div className="editorial-container text-center">
          <Reveal>
            <p className="editorial-label">Commission &amp; Collaboration</p>
            <h2 className="mx-auto mt-3 max-w-3xl font-serif text-3xl font-normal leading-[1.12] text-text-primary sm:text-5xl">
              Have a project in mind? Let&apos;s create something memorable.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
              Available for cinematography, photography and video editing assignments across India.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <LinkButton href="/contact" variant="primary" size="lg">
                Start a Project Enquiry
                <ArrowRight className="h-4 w-4" />
              </LinkButton>
              <LinkButton href="/work" variant="outline" size="lg">
                Browse Portfolio
              </LinkButton>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
