import { useEffect, useState } from "react";
import { ArrowRight, Download, Languages, Camera, Wrench } from "lucide-react";
import { fetchPublicProfile, fetchVisibleExperience } from "@/lib/data/publicQueries";
import { DEFAULT_EXPERIENCE, DEFAULT_PROFILE } from "@/lib/data/defaults";
import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/Button";
import { resolveProfileImageUrl } from "@/lib/heroAsset";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { Experience, Profile } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function AboutPage() {
  const configured = isSupabaseConfigured();
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [experience, setExperience] = useState<Experience[]>(
    configured ? [] : DEFAULT_EXPERIENCE
  );

  useDocumentTitle(
    "About | Suman Samanta",
    "About Suman Samanta — Cinematographer, Photographer and Video Editor available across India."
  );

  useEffect(() => {
    if (!configured) return;
    void Promise.all([fetchPublicProfile(), fetchVisibleExperience()]).then(
      ([p, exp]) => {
        setProfile(p);
        setExperience(exp);
      }
    );
  }, [configured]);

  return (
    <div className="bg-transparent pb-14 pt-24 lg:pb-20 lg:pt-28">
      <div className="editorial-container">
        <div className="grid gap-8 border-b border-border pb-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-12">
          <Reveal className="lg:col-span-4">
            <div className="group mx-auto w-full max-w-[356px] rounded-xl border border-accent/35 bg-bg-card p-1 shadow-[0_14px_36px_rgba(0,0,0,0.55)] transition-all duration-300 ease-cinematic hover:-translate-y-1 hover:border-accent/80 lg:mx-0">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[9px] bg-bg-secondary">
                <img
                  src={resolveProfileImageUrl(profile.profile_image_url)}
                  alt={`${profile.full_name} portrait`}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-cinematic group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg-primary/40 via-transparent to-transparent"
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-8">
            <p className="editorial-label">About</p>
            <h1 className="mt-3 font-serif text-4xl font-normal leading-[1.08] text-text-primary sm:text-5xl lg:text-6xl">
              {profile.full_name}
            </h1>
            <p className="mt-3 font-label text-xs uppercase tracking-[0.2em] text-accent">
              {profile.professional_title}
            </p>
            <p className="mt-6 text-base leading-relaxed text-text-secondary sm:text-lg">
              {profile.bio}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">
              {profile.journey_summary}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <LinkButton href="/contact" variant="primary" size="lg">
                Start a Conversation
                <ArrowRight className="h-4 w-4" />
              </LinkButton>
              {profile.cv_url ? (
                <LinkButton
                  href={profile.cv_url}
                  external
                  variant="outline"
                  size="lg"
                >
                  Download CV
                  <Download className="h-4 w-4" />
                </LinkButton>
              ) : (
                <span className="border border-border bg-bg-card px-5 py-3.5 font-label text-xs uppercase tracking-[0.18em] text-text-secondary">
                  CV PDF (Link via Admin Profile)
                </span>
              )}
            </div>
          </Reveal>
        </div>

        <section className="border-b border-border py-10 lg:py-12">
          <div className="grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <p className="editorial-label">Creative Philosophy</p>
              <h2 className="mt-2 font-serif text-3xl text-text-primary">
                Intent Before Effect
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-8">
              <p className="font-serif text-2xl italic leading-relaxed text-text-primary sm:text-3xl">
                &ldquo;{profile.philosophy}&rdquo;
              </p>
            </Reveal>
          </div>
        </section>

        <section className="border-b border-border py-10 lg:py-12">
          <Reveal>
            <p className="editorial-label">Journey</p>
            <h2 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
              Experience &amp; Roles
            </h2>
          </Reveal>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {experience.map((item) => (
              <div
                key={item.id}
                className="grid gap-3 py-5 md:grid-cols-12 md:items-baseline"
              >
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
            ))}
          </div>
        </section>

        <section className="grid gap-6 border-b border-border py-10 lg:grid-cols-3 lg:py-12">
          <Reveal className="border border-border bg-bg-card p-6">
            <div className="flex items-center gap-3">
              <Camera className="h-5 w-5 text-accent" />
              <h2 className="font-serif text-2xl text-text-primary">
                Technical Skills
              </h2>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-text-secondary">
              {profile.skills.map((skill) => (
                <li
                  key={skill}
                  className="border-b border-border/60 pb-2 last:border-none"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="border border-border bg-bg-card p-6">
            <div className="flex items-center gap-3">
              <Wrench className="h-5 w-5 text-accent" />
              <h2 className="font-serif text-2xl text-text-primary">Equipment</h2>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-text-secondary">
              {profile.equipment.map((item) => (
                <li
                  key={item}
                  className="border-b border-border/60 pb-2 last:border-none"
                >
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.16} className="border border-border bg-bg-card p-6">
            <div className="flex items-center gap-3">
              <Languages className="h-5 w-5 text-accent" />
              <h2 className="font-serif text-2xl text-text-primary">Languages</h2>
            </div>
            <ul className="mt-6 space-y-2.5 text-sm text-text-secondary">
              {profile.languages.map((lang) => (
                <li
                  key={lang}
                  className="border-b border-border/60 pb-2 last:border-none"
                >
                  {lang}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-text-secondary">
              Based in {profile.location} — available for freelance productions and shoots across India.
            </p>
          </Reveal>
        </section>

        <section className="pt-10 text-center lg:pt-12">
          <h2 className="font-serif text-3xl text-text-primary sm:text-4xl">
            Let&apos;s collaborate on your next visual story.
          </h2>
          <div className="mt-6 flex justify-center">
            <LinkButton href="/contact" variant="primary" size="lg">
              Get in Touch
              <ArrowRight className="h-4 w-4" />
            </LinkButton>
          </div>
        </section>
      </div>
    </div>
  );
}
