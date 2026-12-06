import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Mail,
  MapPin,
  MessageCircle,
  Languages,
  ArrowUpRight,
  Phone,
  Instagram,
} from "lucide-react";
import { fetchPublicProfile, fetchSiteSettings } from "@/lib/data/publicQueries";
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from "@/lib/data/defaults";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Reveal } from "@/components/motion/Reveal";
import { buildTelUrl, buildWhatsAppUrl } from "@/lib/utils";
import type { Profile, SiteSettings } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useDocumentTitle(
    "Contact | Suman Samanta",
    "Send a project enquiry for cinematography, photography, commercial video production or video editing across India."
  );

  useEffect(() => {
    void Promise.all([fetchPublicProfile(), fetchSiteSettings()]).then(
      ([p, s]) => {
        setProfile(p);
        setSettings(s);
      }
    );
  }, []);

  const contactEmail =
    profile.email && !profile.email.includes("PLACEHOLDER")
      ? profile.email
      : "clickswithsuman@gmail.com";
  const contactPhone =
    profile.whatsapp && !profile.whatsapp.includes("PLACEHOLDER")
      ? profile.whatsapp
      : "+91 6294359714";
  const instagramValue =
    profile.instagram && !profile.instagram.includes("PLACEHOLDER")
      ? profile.instagram
      : "https://www.instagram.com/clickswithsuman/";
  const instagramHref = instagramValue.startsWith("http")
    ? instagramValue
    : `https://www.instagram.com/${instagramValue.replace(/^@/, "")}/`;

  return (
    <div className="bg-transparent pb-14 pt-24 lg:pb-20 lg:pt-28">
      <div className="editorial-container">
        <Reveal>
          <p className="editorial-label">Enquiries</p>
          <h1 className="mt-2 font-serif text-3xl font-normal leading-[1.08] text-text-primary sm:mt-3 sm:text-5xl lg:text-6xl">
            Start a Project
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary sm:mt-4 sm:text-base">
            Share your project details, location and timeline. Available for shoots and post-production commissions across India.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <div className="border border-border bg-bg-card p-7">
              <p className="editorial-label">Availability</p>
              <div className="mt-4 flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p className="text-sm text-text-primary">{settings.availability_text}</p>
              </div>
              <div className="mt-4 flex items-start gap-3">
                <Languages className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p className="text-sm text-text-secondary">
                  Languages: {profile.languages.join(", ")}
                </p>
              </div>
            </div>

            <div className="border border-border bg-bg-card p-7">
              <p className="editorial-label">Direct Channels</p>
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <p className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                      Phone
                    </p>
                    <a
                      href={buildTelUrl(contactPhone)}
                      className="text-sm text-text-primary hover:text-accent"
                    >
                      {contactPhone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <p className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                      Email
                    </p>
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-sm text-text-primary hover:text-accent"
                    >
                      {contactEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <Instagram className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <p className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                      Instagram
                    </p>
                    <a
                      href={instagramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-text-primary hover:text-accent"
                    >
                      @clickswithsuman
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-border pt-4">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <p className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                      WhatsApp Shortcut
                    </p>
                    <a
                      href={buildWhatsAppUrl(
                        contactPhone,
                        "Hello Suman, I would like to enquire about a project."
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 border border-accent px-4 py-2 font-label text-[11px] uppercase tracking-[0.18em] text-accent transition-colors hover:bg-accent hover:text-bg-primary"
                    >
                      Message on WhatsApp
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <EnquiryForm initialProjectType={searchParams.get("type") ?? ""} />
          </div>
        </div>
      </div>
    </div>
  );
}
