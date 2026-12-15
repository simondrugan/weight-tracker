-- Weight tracker database setup.
-- Run once in Supabase: SQL Editor → New query → paste this whole file → Run.
-- Safe to run again: it won't delete any data.

-- One row per person per day. Weights are stored in kg.
create table if not exists public.weights (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  weight_kg  numeric(5, 2) not null check (weight_kg > 0 and weight_kg < 700),
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

-- Row Level Security: each signed-in person can only see and change their own rows.
alter table public.weights enable row level security;

drop policy if exists "Users manage their own weights" on public.weights;
create policy "Users manage their own weights" on public.weights
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Let the website (signed-in users only) reach the table through Supabase's API.
grant select, insert, update, delete on public.weights to authenticated;

-- Tiny function the GitHub keep-alive job calls so the free project isn't paused
-- for inactivity. It reads no data.
create or replace function public.ping()
returns text
language sql
stable
as $$ select 'ok' $$;

grant execute on function public.ping() to anon, authenticated;
