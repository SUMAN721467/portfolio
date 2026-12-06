import { Link } from "react-router-dom";
import { Mail, MessageCircle, Instagram, ArrowUpRight, Phone } from "lucide-react";
import type { Profile, SiteSettings } from "@/types/database";
import { buildTelUrl, buildWhatsAppUrl } from "@/lib/utils";

interface FooterProps {
  profile: Profile;
  settings: SiteSettings;
}

export function Footer({ profile, settings }: FooterProps) {
  const year = new Date().getFullYear();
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
    <footer className="border-t border-border bg-bg-secondary/75 backdrop-blur-sm">
      <div className="editorial-container py-10 lg:py-12">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-serif text-2xl tracking-[0.14em] text-text-primary">
              {profile.full_name.toUpperCase()}
            </p>
            <p className="mt-2 font-label text-xs uppercase tracking-[0.18em] text-accent">
              {profile.professional_title}
            </p>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-text-secondary">
              {settings.footer_note || profile.intro_subtitle}
            </p>
            <p className="mt-3 font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
              {settings.availability_text}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="editorial-label">Navigation</p>
            <ul className="mt-4 space-y-2.5 text-sm text-text-secondary">
              <li>
                <Link to="/" className="transition-colors hover:text-text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/work" className="transition-colors hover:text-text-primary">
                  Work
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-text-primary">
                  About
                </Link>
              </li>
              <li>
                <Link to="/services" className="transition-colors hover:text-text-primary">
                  Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-text-primary">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="editorial-label">Direct Contact</p>
            <ul className="mt-4 space-y-3 text-sm text-text-secondary">
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-accent" />
                <a
                  href={buildTelUrl(contactPhone)}
                  className="transition-colors hover:text-text-primary"
                >
                  {contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-accent" />
                <a
                  href={`mailto:${contactEmail}`}
                  className="transition-colors hover:text-text-primary"
                >
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MessageCircle className="h-4 w-4 shrink-0 text-accent" />
                <a
                  href={buildWhatsAppUrl(
                    contactPhone,
                    "Hello Suman, I would like to discuss a visual project."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-text-primary"
                >
                  WhatsApp ({contactPhone}) <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Instagram className="h-4 w-4 shrink-0 text-accent" />
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-text-primary"
                >
                  Instagram (@clickswithsuman) <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 text-xs text-text-secondary sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {profile.full_name}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="transition-colors hover:text-text-primary">
              Privacy Policy
            </Link>
            <Link to="/admin" className="transition-colors hover:text-text-primary">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
