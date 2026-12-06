-- ============================================================================
-- Migration 0005: Separate Phone & Large-Screen Hero Banner URL
-- Run this in Supabase SQL Editor.
-- ============================================================================

alter table public.site_settings
  add column if not exists hero_mobile_image_url text not null default '';
