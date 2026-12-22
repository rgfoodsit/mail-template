-- ============================================================================
-- RG Foods HTML Email Template Builder — Supabase PostgreSQL & Storage Schema
-- ============================================================================

create table if not exists public.email_themes (
  id text primary key,
  name text not null,
  description text not null default '',
  is_built_in boolean not null default false,
  token_set jsonb not null,
  typography jsonb not null,
  logo_asset_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.email_templates (
  id text primary key,
  name text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'ready', 'archived')),
  active_theme_id text not null default 'rg-foods-reference',
  schema_version integer not null default 1,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.email_template_versions (
  id text primary key,
  template_id text not null references public.email_templates(id) on delete cascade,
  version_number integer not null,
  label text not null,
  snapshot jsonb not null,
  created_by text not null default 'staff',
  created_at timestamptz not null default now(),
  unique (template_id, version_number)
);

create table if not exists public.email_assets (
  id text primary key,
  filename text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes >= 0),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  storage_key text not null unique,
  public_url text not null check (public_url ~ '^https://'),
  provider text not null check (provider in ('supabase', 'cloudinary', 's3', 'external')),
  alt_text text not null default '',
  tags text[] not null default array['general'],
  created_at timestamptz not null default now()
);

create index if not exists idx_template_versions_template_id
  on public.email_template_versions(template_id, version_number desc);

create index if not exists idx_email_assets_tags
  on public.email_assets using gin(tags);

-- Create a public read bucket for hosted email images (uploads go via server service-role key)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'email-assets',
  'email-assets',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do nothing;

-- Optional: Enable Row Level Security (RLS) when exposing Supabase to authenticated staff.
-- Keep uploads strictly behind the server API using SUPABASE_SERVICE_ROLE_KEY.
-- Example policy after enabling Supabase Auth:
--   alter table public.email_templates enable row level security;
--   create policy "authenticated manage templates" on public.email_templates
--     for all to authenticated using (true) with check (true);
--   alter table public.email_assets enable row level security;
--   create policy "public read assets" on public.email_assets
--     for select using (true);
