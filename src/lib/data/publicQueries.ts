import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_EXPERIENCE,
  DEFAULT_PROFILE,
  DEFAULT_PROJECT_MEDIA,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SHOW_REELS,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/data/defaults";
import type {
  Category,
  Experience,
  Profile,
  Project,
  ProjectMedia,
  ProjectWithDetails,
  Service,
  ShowReel,
  SiteSettings,
  Testimonial,
} from "@/types/database";

export async function fetchPublicProfile(): Promise<Profile> {
  if (!isSupabaseConfigured()) return DEFAULT_PROFILE;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("is_admin", true)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[Supabase] Failed to fetch profile:", error.message);
    return DEFAULT_PROFILE;
  }
  return (data as Profile) ?? DEFAULT_PROFILE;
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_SITE_SETTINGS;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[Supabase] Failed to fetch site_settings:", error.message);
    return DEFAULT_SITE_SETTINGS;
  }
  return (data as SiteSettings) ?? DEFAULT_SITE_SETTINGS;
}

export async function fetchActiveCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return DEFAULT_CATEGORIES;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) {
    throw new Error(error.message);
  }
  return (data as Category[]) ?? [];
}

export async function fetchPublishedProjects(): Promise<Project[]> {
  if (!isSupabaseConfigured()) return DEFAULT_PROJECTS;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*, category:categories(*)")
    .eq("status", "published")
    .order("display_order", { ascending: true })
    .order("project_date", { ascending: false });
  if (error) {
    throw new Error(error.message);
  }
  return (data as Project[]) ?? [];
}

export async function fetchFeaturedProjects(
  settings?: SiteSettings
): Promise<Project[]> {
  const all = await fetchPublishedProjects();
  if (settings?.featured_project_ids && settings.featured_project_ids.length > 0) {
    const byId = new Map(all.map((p) => [p.id, p]));
    const ordered = settings.featured_project_ids
      .map((id) => byId.get(id))
      .filter((p): p is Project => Boolean(p));
    if (ordered.length > 0) return ordered;
  }
  const featured = all.filter((p) => p.is_featured);
  return (featured.length > 0 ? featured : all).slice(0, 8);
}

export async function fetchPublishedProjectBySlug(
  slug: string
): Promise<ProjectWithDetails | null> {
  if (!isSupabaseConfigured()) {
    const found = DEFAULT_PROJECTS.find((p) => p.slug === slug);
    if (!found) return null;
    return {
      ...found,
      media: DEFAULT_PROJECT_MEDIA.filter((m) => m.project_id === found.id),
      related_projects: DEFAULT_PROJECTS.filter((p) => p.id !== found.id).slice(0, 3),
    };
  }

  const supabase = getSupabaseBrowserClient();
  const { data: project, error } = await supabase
    .from("projects")
    .select("*, category:categories(*)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("[Supabase] Failed to fetch project:", error.message);
    return null;
  }
  if (!project) return null;

  const { data: mediaData } = await supabase
    .from("project_media")
    .select("*")
    .eq("project_id", project.id)
    .order("display_order", { ascending: true });

  let related: Project[] = [];
  const relatedIds = (project as Project).related_project_ids ?? [];
  if (relatedIds.length > 0) {
    const { data: relatedData } = await supabase
      .from("projects")
      .select("*, category:categories(*)")
      .in("id", relatedIds)
      .eq("status", "published");
    related = (relatedData as Project[]) ?? [];
  }

  if (related.length === 0) {
    const { data: fallbackRelated } = await supabase
      .from("projects")
      .select("*, category:categories(*)")
      .eq("status", "published")
      .neq("id", project.id)
      .order("project_date", { ascending: false })
      .limit(3);
    related = (fallbackRelated as Project[]) ?? [];
  }

  return {
    ...(project as Project),
    media: (mediaData as ProjectMedia[]) ?? [],
    related_projects: related,
  };
}

export async function fetchActiveServices(): Promise<Service[]> {
  if (!isSupabaseConfigured()) return DEFAULT_SERVICES;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (error) {
    console.error("[Supabase] Failed to fetch services:", error.message);
    return [];
  }
  return (data as Service[]) ?? [];
}

export async function fetchVisibleExperience(): Promise<Experience[]> {
  if (!isSupabaseConfigured()) return DEFAULT_EXPERIENCE;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("experience")
    .select("*")
    .eq("is_visible", true)
    .order("display_order", { ascending: true });
  if (error) {
    console.error("[Supabase] Failed to fetch experience:", error.message);
    return [];
  }
  return (data as Experience[]) ?? [];
}

export async function fetchVisibleTestimonials(): Promise<Testimonial[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("is_visible", true)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[Supabase] Failed to fetch testimonials:", error.message);
    return [];
  }
  return (data as Testimonial[]) ?? [];
}

export async function fetchVisibleShowReels(): Promise<ShowReel[]> {
  if (!isSupabaseConfigured()) return DEFAULT_SHOW_REELS;
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("show_reels")
    .select("*")
    .eq("is_visible", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[Supabase] Failed to fetch show_reels:", error.message);
    return [];
  }
  return (data as ShowReel[]) ?? [];
}
