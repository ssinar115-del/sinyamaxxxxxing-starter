-- Production persistence blueprint (Supabase SQL)
-- Enable Supabase Auth, then run this in the SQL editor.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  project_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.projects enable row level security;
create policy "users manage own projects" on public.projects
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  name text not null,
  kind text not null check (kind in ('original','generated')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.assets enable row level security;
create policy "users manage own assets" on public.assets
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.clipboards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled clipboard',
  body text not null default '',
  asset_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.clipboards enable row level security;
create policy "users manage own clipboards" on public.clipboards
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create a private Storage bucket named "fashion-assets".
-- Recommended object path: <auth.uid()>/<asset-uuid>/<filename>.
-- Add Storage RLS policies that require the first path segment to equal auth.uid().
-- Never store user OpenAI API keys in these tables or in Storage.
