-- ============================================================================
-- Migration 0006: Allow PDF CV Uploads in Storage & Update Real Contact Details
-- Run this in Supabase SQL Editor.
-- ============================================================================

-- 1. Allow PDF files in portfolio-media bucket for CV uploads
update storage.buckets
set allowed_mime_types = array[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf'
]
where id = 'portfolio-media';

-- 2. Set real contact channels on admin profile
update public.profiles
set
  email = 'clickswithsuman@gmail.com',
  whatsapp = '+91 6294359714',
  instagram = 'https://www.instagram.com/clickswithsuman/'
where is_admin = true;
