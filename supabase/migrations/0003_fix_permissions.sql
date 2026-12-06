-- ============================================================================
-- Migration 0003: Fix Schema & Table Permissions for Supabase API Roles
-- Run this in Supabase SQL Editor if you see:
--   "permission denied for table categories" (or any other public table)
-- ============================================================================

-- 1. Ensure Show Reels table exists (in case 0002 was not run separately)
create table if not exists public.show_reels (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  youtube_url text not null,
  poster_url text,
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_show_reels_visible_order
  on public.show_reels (is_visible, display_order);

drop trigger if exists trg_show_reels_updated_at on public.show_reels;
create trigger trg_show_reels_updated_at before update on public.show_reels
for each row execute function public.set_updated_at();

alter table public.show_reels enable row level security;

drop policy if exists "Public can view visible show reels" on public.show_reels;
create policy "Public can view visible show reels"
  on public.show_reels for select
  using (is_visible = true);

drop policy if exists "Admin can manage show reels" on public.show_reels;
create policy "Admin can manage show reels"
  on public.show_reels for all
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Schema usage grants for Supabase roles (anon, authenticated, service_role)
grant usage on schema public to postgres, anon, authenticated, service_role;

-- 3. Full service_role access for Node.js Admin API (bypasses RLS)
grant all privileges on all tables in schema public to postgres, service_role;
grant all privileges on all sequences in schema public to postgres, service_role;
grant all privileges on all routines in schema public to postgres, service_role;

-- 4. Public read grants (enforced by Row-Level Security policies)
grant select on table
  public.profiles,
  public.categories,
  public.projects,
  public.project_media,
  public.services,
  public.experience,
  public.testimonials,
  public.site_settings,
  public.show_reels
  to anon, authenticated;

-- 5. Default privileges for any future tables/sequences created in schema public
alter default privileges for role postgres in schema public
  grant all on tables to postgres, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to postgres, service_role;
alter default privileges for role postgres in schema public
  grant all on routines to postgres, service_role;
