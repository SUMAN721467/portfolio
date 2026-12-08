-- ============================================================================
-- Migration 0007: Admin Password Management Table
-- Run this in Supabase SQL Editor to allow changing the admin password from
-- Website Settings -> Change Administrator Password.
-- ============================================================================

create table if not exists public.admin_credentials (
  id uuid primary key default gen_random_uuid(),
  login_id text unique not null,
  password_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_credentials enable row level security;

-- Lock down completely: public anon & authenticated roles have zero access.
-- Only the server backend (service_role) reads and updates password hashes.
revoke all on table public.admin_credentials from anon, authenticated;
grant all on table public.admin_credentials to service_role;
