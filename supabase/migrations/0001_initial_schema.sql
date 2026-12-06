-- ============================================================================
-- SUMAN SAMANTA — PROFESSIONAL CINEMATIC PORTFOLIO
-- Initial PostgreSQL Schema, Indexes, Triggers, RLS Policies & Grounded Seed
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Updated-at Trigger Helper
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

-- 2.1 profiles (Single portfolio owner / administrator)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null default 'Suman Samanta',
  professional_title text not null default 'Cinematographer | Photographer | Video Editor',
  tagline text not null default 'Capturing Stories. Creating Visuals.',
  intro_subtitle text not null default 'Visual storytelling through photography, cinematography and creative filmmaking.',
  bio text not null default '',
  journey_summary text not null default '',
  philosophy text not null default '',
  profile_image_url text not null default '/assets/profile-photo.jpg',
  location text not null default 'India',
  languages text[] not null default array['English', 'Hindi', 'Bengali'],
  skills text[] not null default array[
    'Cinematography',
    'Editorial & Portrait Photography',
    'Commercial Video Production',
    'Video Editing & Pacing',
    'Color Grading',
    'Visual Storytelling'
  ],
  equipment text[] not null default array[
    'Add your primary camera body in Admin Profile',
    'Add your lenses & lighting kit in Admin Profile',
    'Add your post-production workstation & NLE in Admin Profile'
  ],
  cv_url text not null default '',
  email text not null default '',
  whatsapp text not null default '',
  instagram text not null default '',
  social_links jsonb not null default '{}'::jsonb,
  is_admin boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.2 categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.3 projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  work_type text not null default 'photo' check (work_type in ('photo', 'video')),
  short_description text not null default '',
  full_description text not null default '',
  cover_image_url text not null default '/placeholders/frame-landscape.svg',
  cover_image_width integer not null default 1600 check (cover_image_width > 0),
  cover_image_height integer not null default 1000 check (cover_image_height > 0),
  project_date date not null default current_date,
  client_name text not null default '',
  role text not null default 'Cinematographer, Photographer & Editor',
  bts_notes text not null default '',
  credits jsonb not null default '[]'::jsonb,
  related_project_ids uuid[] not null default '{}'::uuid[],
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  seo_title text not null default '',
  seo_description text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.4 project_media (Gallery images, BTS stills, videos, and media library assets)
create table if not exists public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  media_type text not null check (media_type in ('image', 'video')),
  section text not null default 'gallery' check (section in ('gallery', 'bts', 'video', 'library')),
  url text not null,
  cloudinary_public_id text,
  video_source text check (video_source is null or video_source in ('youtube', 'vimeo', 'cloudinary')),
  poster_url text,
  title text not null default '',
  caption text not null default '',
  alt_text text not null default '',
  width integer not null default 1600 check (width > 0),
  height integer not null default 900 check (height > 0),
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.5 services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text not null default '',
  description text not null default '',
  cover_image_url text not null default '/placeholders/frame-wide.svg',
  deliverables text[] not null default '{}'::text[],
  related_project_ids uuid[] not null default '{}'::uuid[],
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.6 experience
create table if not exists public.experience (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  designation text not null,
  start_date text not null,
  end_date text,
  is_current boolean not null default false,
  location text not null default '',
  description text not null default '',
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.7 testimonials (Only genuine client reviews; hidden by default until published)
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  designation text not null default '',
  organization text not null default '',
  review text not null,
  photograph_url text,
  project_id uuid references public.projects(id) on delete set null,
  is_visible boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.8 enquiries (Strictly admin-only read/write; public submissions go via server API)
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  project_type text not null,
  project_location text not null,
  expected_date text,
  budget_range text not null default '',
  description text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'converted', 'archived')),
  private_notes text not null default '',
  ip_hash text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2.9 site_settings (Singleton website settings)
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  hero_image_url text not null default '/assets/hero-image.png',
  hero_mobile_image_url text not null default '',
  hero_heading text not null default 'Capturing Stories. Creating Visuals.',
  hero_subtitle text not null default 'Visual storytelling through photography, cinematography and creative filmmaking.',
  hero_tagline text not null default 'Cinematographer | Photographer | Video Editor',
  availability_text text not null default 'Available for Projects Across India',
  featured_project_ids uuid[] not null default '{}'::uuid[],
  footer_note text not null default 'Visual storytelling across India.',
  default_seo_title text not null default 'Suman Samanta — Cinematographer | Photographer | Video Editor',
  default_seo_description text not null default 'Visual storytelling through photography, cinematography and creative filmmaking. Available for projects across India.',
  social_share_image_url text not null default '/assets/hero-image.png',
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 3. Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_categories_active_order on public.categories (is_active, display_order);
create index if not exists idx_projects_status_featured_order on public.projects (status, is_featured, display_order, project_date desc);
create index if not exists idx_projects_category on public.projects (category_id);
create index if not exists idx_project_media_project_section on public.project_media (project_id, section, display_order);
create index if not exists idx_services_active_order on public.services (is_active, display_order);
create index if not exists idx_experience_visible_order on public.experience (is_visible, display_order);
create index if not exists idx_testimonials_visible on public.testimonials (is_visible);
create index if not exists idx_enquiries_status_created on public.enquiries (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Updated-at Triggers
-- ----------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists trg_project_media_updated_at on public.project_media;
create trigger trg_project_media_updated_at before update on public.project_media
for each row execute function public.set_updated_at();

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at before update on public.services
for each row execute function public.set_updated_at();

drop trigger if exists trg_experience_updated_at on public.experience;
create trigger trg_experience_updated_at before update on public.experience
for each row execute function public.set_updated_at();

drop trigger if exists trg_testimonials_updated_at on public.testimonials;
create trigger trg_testimonials_updated_at before update on public.testimonials
for each row execute function public.set_updated_at();

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at before update on public.enquiries
for each row execute function public.set_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at before update on public.site_settings
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Admin Authorization Helper & Row Level Security (RLS)
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = auth.uid()
      and is_admin = true
  );
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.services enable row level security;
alter table public.experience enable row level security;
alter table public.testimonials enable row level security;
alter table public.enquiries enable row level security;
alter table public.site_settings enable row level security;

-- profiles
create policy "Public can view portfolio owner profile"
  on public.profiles for select
  using (is_admin = true);

create policy "Admin can manage profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- categories
create policy "Public can view active categories"
  on public.categories for select
  using (is_active = true);

create policy "Admin can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- projects
create policy "Public can view published projects"
  on public.projects for select
  using (status = 'published');

create policy "Admin can manage projects"
  on public.projects for all
  using (public.is_admin())
  with check (public.is_admin());

-- project_media
create policy "Public can view media for published projects"
  on public.project_media for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and p.status = 'published'
    )
  );

create policy "Admin can manage project media"
  on public.project_media for all
  using (public.is_admin())
  with check (public.is_admin());

-- services
create policy "Public can view active services"
  on public.services for select
  using (is_active = true);

create policy "Admin can manage services"
  on public.services for all
  using (public.is_admin())
  with check (public.is_admin());

-- experience
create policy "Public can view visible experience"
  on public.experience for select
  using (is_visible = true);

create policy "Admin can manage experience"
  on public.experience for all
  using (public.is_admin())
  with check (public.is_admin());

-- testimonials
create policy "Public can view visible testimonials"
  on public.testimonials for select
  using (is_visible = true);

create policy "Admin can manage testimonials"
  on public.testimonials for all
  using (public.is_admin())
  with check (public.is_admin());

-- enquiries (Strictly admin-only; public writes occur through validated server route with service role)
create policy "Admin can manage enquiries"
  on public.enquiries for all
  using (public.is_admin())
  with check (public.is_admin());

-- site_settings
create policy "Public can view site settings"
  on public.site_settings for select
  using (true);

create policy "Admin can manage site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Grounded Seed Data (No fabricated clients, awards, or testimonials)
-- ----------------------------------------------------------------------------
insert into public.profiles (
  full_name,
  professional_title,
  tagline,
  intro_subtitle,
  bio,
  journey_summary,
  philosophy,
  location,
  languages,
  email,
  whatsapp,
  instagram,
  is_admin
)
select
  'Suman Samanta',
  'Cinematographer | Photographer | Video Editor',
  'Capturing Stories. Creating Visuals.',
  'Visual storytelling through photography, cinematography and creative filmmaking.',
  'I am Suman Samanta, a cinematographer, photographer and video editor crafting visual stories for brands, events, production houses, wedding clients, music artists and individual creators across India.',
  'Currently undertaking an internship at Lovely Professional University (LPU) since October 2026, following one year of hands-on production work as a Cinematographer at Pentaomnia, a student organization at LPU. Available for freelance assignments across India.',
  'Every frame should carry intent—balancing composition, natural and sculpted light, and editorial pacing in post-production so the story feels honest and enduring.',
  'India',
  array['English', 'Hindi', 'Bengali'],
  'clickswithsuman@gmail.com',
  '+91 6294359714',
  'https://www.instagram.com/clickswithsuman/',
  true
where not exists (select 1 from public.profiles);

insert into public.site_settings (
  hero_image_url,
  hero_heading,
  hero_subtitle,
  hero_tagline,
  availability_text
)
select
  '/assets/hero-image.png',
  'Capturing Stories. Creating Visuals.',
  'Visual storytelling through photography, cinematography and creative filmmaking.',
  'Cinematographer | Photographer | Video Editor',
  'Available for Projects Across India'
where not exists (select 1 from public.site_settings);

insert into public.categories (name, slug, description, display_order, is_active)
values
  ('Cinematography', 'cinematography', 'Narrative, documentary, and camera movement driven motion projects.', 1, true),
  ('Photography', 'photography', 'Editorial portraits, atmosphere, and still frames.', 2, true),
  ('Commercial Videos', 'commercial-videos', 'Brand films, campaign visuals, and promotional pieces.', 3, true),
  ('Event Coverage', 'event-coverage', 'Live events, institutional productions, and cultural coverage.', 4, true),
  ('Video Editing', 'video-editing', 'Post-production assembly, rhythm, sound, and color grading.', 5, true),
  ('Reels & Social Media', 'reels-social-media', 'Vertical storytelling engineered for modern digital platforms.', 6, true),
  ('Personal Creative Projects', 'personal-creative-projects', 'Independent visual studies and experimental short films.', 7, true)
on conflict (slug) do nothing;

insert into public.experience (organization, designation, start_date, end_date, is_current, location, description, display_order, is_visible)
select * from (values
  ('Lovely Professional University (LPU)', 'Creative & Production Intern', 'October 2026', null, true, 'Punjab, India', 'Undertaking an internship at Lovely Professional University (LPU) beginning October 2026, contributing across visual production, camera work and post-production.', 1, true),
  ('Pentaomnia, LPU', 'Cinematographer', '1 Year Tenure', null, false, 'LPU, India', 'Worked for one year as a Cinematographer at Pentaomnia, a student organization at Lovely Professional University, capturing events, visual narratives and collaborative productions.', 2, true),
  ('Freelance Creative Professional', 'Cinematographer, Photographer & Video Editor', 'Available Now', null, true, 'Across India', 'Working independently with brands, event organizers, production houses, wedding clients, music artists and creators across India.', 3, true)
) as v(organization, designation, start_date, end_date, is_current, location, description, display_order, is_visible)
where not exists (select 1 from public.experience);

insert into public.services (title, slug, short_description, description, cover_image_url, deliverables, display_order, is_active)
values
  (
    'Photography',
    'photography',
    'Editorial portraits, brand imagery, and event stills composed with restraint and natural depth.',
    'Thoughtfully lit and composed photography tailored for brands, creators, portraits, and live occasions across India.',
    '/placeholders/frame-portrait.svg',
    array['Pre-shoot moodboard & creative direction', 'On-location or studio photography', 'Curated high-resolution edited stills', 'Color-calibrated web & print exports'],
    1,
    true
  ),
  (
    'Cinematography',
    'cinematography',
    'Intentional camera movement, framing, and lighting for films, music videos, and visual narratives.',
    'End-to-end camera and lighting execution for narrative shorts, music artists, production houses, and creative commissions.',
    '/placeholders/frame-cinema.svg',
    array['Shot list & visual treatment collaboration', 'Camera operation & lighting design', 'Log / RAW cinema capture', 'Coordinated production workflow'],
    2,
    true
  ),
  (
    'Commercial Video Production',
    'commercial-video-production',
    'Purpose-built brand films and promotional stories designed to communicate clearly and memorably.',
    'From concept framing to final master, creating visual campaigns for businesses, startups, and institutions.',
    '/placeholders/frame-landscape.svg',
    array['Concept & visual pacing outline', 'Multi-setup production shoot', 'Clean audio & visual polish', 'Master delivery in 16:9 & vertical formats'],
    3,
    true
  ),
  (
    'Event & Wedding Coverage',
    'event-and-wedding-coverage',
    'Documentary-style films and atmospheric stills preserving real moments without intrusion.',
    'Discreet, cinematic coverage for live events, institutional gatherings, and wedding celebrations across India.',
    '/placeholders/frame-wide.svg',
    array['Full-event photo & cinema coverage', 'Highlight film & teaser edit', 'Curated documentary stills gallery', 'Online gallery delivery'],
    4,
    true
  ),
  (
    'Social Media Content',
    'social-media-content',
    'High-impact vertical reels and short-form visual stories crafted for artists and brands.',
    'Short-form video and portrait assets shaped for Instagram Reels and digital campaigns without sacrificing craft.',
    '/placeholders/frame-tall.svg',
    array['Vertical 9:16 cinematography & framing', 'Rhythmic edit & sound design', 'Platform-ready color & sharpness', 'Fast turnaround batches'],
    5,
    true
  ),
  (
    'Video Editing & Color Grading',
    'video-editing-and-color-grading',
    'Rhythmic storytelling, seamless pacing, sound shaping, and filmic color grading in post.',
    'Remote and on-site post-production for directors, production houses, creators, and commercial teams.',
    '/placeholders/frame-square.svg',
    array['Narrative assembly & fine cut', 'Rhythm, pacing & sound sync', 'Primary & look-based color grading', 'Multi-aspect final masters'],
    6,
    true
  )
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 7. Explicit Schema & Role Grants for Supabase API Roles
-- ----------------------------------------------------------------------------
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on all tables in schema public to postgres, service_role;
grant all privileges on all sequences in schema public to postgres, service_role;
grant all privileges on all routines in schema public to postgres, service_role;

grant select on table
  public.profiles,
  public.categories,
  public.projects,
  public.project_media,
  public.services,
  public.experience,
  public.testimonials,
  public.site_settings
  to anon, authenticated;

alter default privileges for role postgres in schema public
  grant all on tables to postgres, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to postgres, service_role;
alter default privileges for role postgres in schema public
  grant all on routines to postgres, service_role;
