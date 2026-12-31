-- run this once in the Supabase SQL editor
create extension if not exists "pgcrypto";

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'untitled',
  body text not null,
  kind text not null default 'letter'
    check (kind in ('letter', 'fragment', 'message', 'voice note')),
  person text,
  color text not null default '#d8ff35',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists entries_user_updated_idx
  on public.entries(user_id, updated_at desc);

alter table public.entries enable row level security;

drop policy if exists "users can read own entries" on public.entries;
create policy "users can read own entries"
  on public.entries for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users can create own entries" on public.entries;
create policy "users can create own entries"
  on public.entries for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users can update own entries" on public.entries;
create policy "users can update own entries"
  on public.entries for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "users can delete own entries" on public.entries;
create policy "users can delete own entries"
  on public.entries for delete to authenticated
  using (auth.uid() = user_id);
