-- ============================================================================
-- Migration 0004: Work Type (Photo / Video) & Supabase Storage Media Bucket
-- Run this in Supabase SQL Editor.
-- ============================================================================

-- 1. Add work_type ('photo' | 'video') column to public.projects
alter table public.projects
  add column if not exists work_type text not null default 'photo'
  check (work_type in ('photo', 'video'));

-- 2. Create public Supabase Storage bucket for direct portfolio & cover uploads
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 26214400,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

-- 3. Allow public visitors to read images stored in portfolio-media
drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');
