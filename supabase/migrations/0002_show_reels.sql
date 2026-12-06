-- ============================================================================
-- Migration 0002: Show Reels (9:16 Vertical YouTube Reels Section)
-- Run this in Supabase SQL Editor if 0001_initial_schema.sql was already run.
-- ============================================================================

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

grant all privileges on table public.show_reels to postgres, service_role;
grant select on table public.show_reels to anon, authenticated;
