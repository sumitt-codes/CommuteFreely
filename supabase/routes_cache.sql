create extension if not exists "pgcrypto";

create table if not exists public.routes_cache (
  id uuid primary key default gen_random_uuid(),
  from_city text not null,
  to_city text not null,
  travel_time text not null,
  route jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists routes_cache_lookup_idx
  on public.routes_cache (from_city, to_city, created_at desc);
