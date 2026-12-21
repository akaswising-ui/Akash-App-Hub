create extension if not exists pgcrypto;

create table if not exists public.app_submissions (
  id uuid primary key default gen_random_uuid(),
  app_name text not null check (char_length(app_name) between 2 and 80),
  description text not null check (char_length(description) between 20 and 3000),
  category text not null,
  creator_name text not null,
  creator_email text not null,
  app_file_path text not null,
  icon_file_path text,
  website_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

create index if not exists app_submissions_status_created_idx
  on public.app_submissions (status, created_at desc);

alter table public.app_submissions enable row level security;

-- No public policies are intentionally created. Only the backend service-role key
-- can read or write submissions. Never expose that key in browser code.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'creator-submissions',
  'creator-submissions',
  false,
  524288000,
  array[
    'application/vnd.android.package-archive',
    'application/octet-stream',
    'application/zip',
    'application/x-zip-compressed',
    'application/vnd.android.aab',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;