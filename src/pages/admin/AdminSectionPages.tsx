import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/adminFetch";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { WorkManager } from "@/components/admin/WorkManager";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";
import { TestimonialsManager } from "@/components/admin/TestimonialsManager";
import { ExperienceManager } from "@/components/admin/ExperienceManager";
import { ServicesManager } from "@/components/admin/ServicesManager";
import { ReelsManager } from "@/components/admin/ReelsManager";
import { ProfileManager } from "@/components/admin/ProfileManager";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from "@/lib/data/defaults";
import type {
  Category,
  Enquiry,
  Experience,
  Profile,
  Project,
  Service,
  ShowReel,
  SiteSettings,
  Testimonial,
} from "@/types/database";

export function AdminCategoriesPage() {
  const [state, setState] = useState<{
    categories: Category[];
    error: string | null;
  } | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { categories?: Category[]; error?: string } | null) => {
        if (d) {
          setState({
            categories: d.categories ?? [],
            error: d.error ?? null,
          });
        }
      });
  }, []);
  if (!state) return <p className="text-sm text-text-secondary">Loading categories...</p>;
  return (
    <CategoriesManager
      initialCategories={state.categories}
      initialError={state.error}
    />
  );
}

export function AdminWorkPage() {
  const [data, setData] = useState<{
    projects: Project[];
    categories: Category[];
    error: string | null;
  } | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            projects?: Project[];
            categories?: Category[];
            error?: string;
          } | null
        ) => {
          if (d) {
            setData({
              projects: d.projects ?? [],
              categories: d.categories ?? [],
              error: d.error ?? null,
            });
          }
        }
      );
  }, []);
  if (!data) return <p className="text-sm text-text-secondary">Loading work folders...</p>;
  return (
    <WorkManager
      initialProjects={data.projects}
      categories={data.categories}
      initialError={data.error}
    />
  );
}

export function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/enquiries")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enquiries?: Enquiry[] } | null) => {
        if (d) setEnquiries(d.enquiries ?? []);
      });
  }, []);
  if (!enquiries) return <p className="text-sm text-text-secondary">Loading enquiries...</p>;
  return <EnquiriesManager initialEnquiries={enquiries} />;
}

export function AdminTestimonialsPage() {
  const [data, setData] = useState<{
    testimonials: Testimonial[];
    projects: Project[];
  } | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/testimonials")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { testimonials?: Testimonial[]; projects?: Project[] } | null) => {
        if (d)
          setData({
            testimonials: d.testimonials ?? [],
            projects: d.projects ?? [],
          });
      });
  }, []);
  if (!data) return <p className="text-sm text-text-secondary">Loading testimonials...</p>;
  return (
    <TestimonialsManager
      initialTestimonials={data.testimonials}
      projects={data.projects}
    />
  );
}

export function AdminExperiencePage() {
  const [items, setItems] = useState<Experience[] | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/experience")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { experience?: Experience[] } | null) => {
        if (d) setItems(d.experience ?? []);
      });
  }, []);
  if (!items) return <p className="text-sm text-text-secondary">Loading experience...</p>;
  return <ExperienceManager initialExperience={items} />;
}

export function AdminServicesPage() {
  const [services, setServices] = useState<Service[] | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/services")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { services?: Service[] } | null) => {
        if (d) setServices(d.services ?? []);
      });
  }, []);
  if (!services) return <p className="text-sm text-text-secondary">Loading services...</p>;
  return <ServicesManager initialServices={services} />;
}

export function AdminProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { profile?: Profile | null } | null) => {
        setProfile(d?.profile ?? DEFAULT_PROFILE);
      });
  }, []);
  if (!profile) return <p className="text-sm text-text-secondary">Loading profile...</p>;
  return <ProfileManager initialProfile={profile} />;
}

export function AdminSettingsPage() {
  const [data, setData] = useState<{
    settings: SiteSettings;
    publishedProjects: Project[];
  } | null>(null);
  useEffect(() => {
    void adminFetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (d: { settings?: SiteSettings | null; publishedProjects?: Project[] } | null) => {
          setData({
            settings: d?.settings ?? DEFAULT_SITE_SETTINGS,
            publishedProjects: d?.publishedProjects ?? [],
          });
        }
      );
  }, []);
  if (!data) return <p className="text-sm text-text-secondary">Loading settings...</p>;
  return (
    <SettingsManager
      initialSettings={data.settings}
      publishedProjects={data.publishedProjects}
    />
  );
}

export function AdminReelsPage() {
  const [data, setData] = useState<{
    reels: ShowReel[];
    tableMissing?: boolean;
  } | null>(null);

  useEffect(() => {
    void adminFetch("/api/admin/reels")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { reels?: ShowReel[]; tableMissing?: boolean } | null) => {
        if (d) {
          setData({ reels: d.reels ?? [], tableMissing: d.tableMissing });
        }
      });
  }, []);

  if (!data) return <p className="text-sm text-text-secondary">Loading show reels...</p>;
  return (
    <ReelsManager
      initialReels={data.reels}
      tableMissing={data.tableMissing}
    />
  );
}
