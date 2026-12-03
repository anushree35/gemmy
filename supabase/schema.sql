-- Gemmy database schema.
-- Run this once in your Supabase project: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to re-run: it drops and recreates the policies and the view.

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_.]{3,24}$'),
  display_name text check (char_length(display_name) <= 40),
  color text not null default '#BFA6FF',
  created_at timestamptz not null default now()
);

create table if not exists public.gems (
  id text primary key check (char_length(id) between 3 and 64),
  name text not null check (char_length(name) between 2 and 120),
  area text not null default '' check (char_length(area) <= 80),
  city text not null check (char_length(city) between 1 and 80),
  country text not null default '' check (char_length(country) <= 80),
  category text not null check (char_length(category) <= 40),
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  tip text check (char_length(tip) <= 500),
  -- Starting score for sample gems before anyone has ranked them.
  base_score numeric(3,1) check (base_score between 0 and 10),
  pair_name text,
  pair_distance text,
  pair_query text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.gem_media (
  id bigint generated always as identity primary key,
  gem_id text not null references public.gems on delete cascade,
  position int not null check (position between 0 and 9),
  kind text not null check (kind in ('scene', 'photo', 'video')),
  scene text,
  path text,
  duration_ms int,
  unique (gem_id, position)
);

-- One row per gem a person has ranked. position is within their sentiment band (0 = best).
create table if not exists public.rankings (
  user_id uuid not null references public.profiles on delete cascade,
  gem_id text not null references public.gems on delete cascade,
  sentiment text not null check (sentiment in ('loved', 'fine', 'disliked')),
  position int not null check (position >= 0),
  score numeric(3,1) not null check (score between 0 and 10),
  updated_at timestamptz not null default now(),
  primary key (user_id, gem_id)
);

create table if not exists public.saves (
  user_id uuid not null references public.profiles on delete cascade,
  gem_id text not null references public.gems on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, gem_id)
);

create table if not exists public.follows (
  follower uuid not null references public.profiles on delete cascade,
  followee uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);

create index if not exists rankings_gem_idx on public.rankings (gem_id);
create index if not exists gem_media_gem_idx on public.gem_media (gem_id);
create index if not exists follows_followee_idx on public.follows (followee);

-- Community score per gem: average of everyone's scores, or the sample base score.
create or replace view public.gem_stats with (security_invoker = true) as
select
  g.id as gem_id,
  coalesce(round(avg(r.score), 1), g.base_score) as score,
  count(r.user_id)::int as ratings
from public.gems g
left join public.rankings r on r.gem_id = g.id
group by g.id;

-- ─────────────────────────────────────────────────────────────
-- Row level security: everyone can read gems and rankings,
-- people can only change their own things.
-- ─────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.gems enable row level security;
alter table public.gem_media enable row level security;
alter table public.rankings enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;

drop policy if exists "profiles readable" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "profiles readable" on public.profiles for select to authenticated using (true);
create policy "create own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "gems readable" on public.gems;
drop policy if exists "create own gems" on public.gems;
drop policy if exists "update own gems" on public.gems;
drop policy if exists "delete own gems" on public.gems;
create policy "gems readable" on public.gems for select to anon, authenticated using (true);
create policy "create own gems" on public.gems for insert to authenticated with check (created_by = (select auth.uid()));
create policy "update own gems" on public.gems for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
create policy "delete own gems" on public.gems for delete to authenticated using (created_by = (select auth.uid()));

drop policy if exists "media readable" on public.gem_media;
drop policy if exists "add media to own gems" on public.gem_media;
drop policy if exists "remove media from own gems" on public.gem_media;
create policy "media readable" on public.gem_media for select to anon, authenticated using (true);
create policy "add media to own gems" on public.gem_media for insert to authenticated
  with check (exists (select 1 from public.gems g where g.id = gem_id and g.created_by = (select auth.uid())));
create policy "remove media from own gems" on public.gem_media for delete to authenticated
  using (exists (select 1 from public.gems g where g.id = gem_id and g.created_by = (select auth.uid())));

drop policy if exists "rankings readable" on public.rankings;
drop policy if exists "manage own rankings" on public.rankings;
create policy "rankings readable" on public.rankings for select to authenticated using (true);
create policy "manage own rankings" on public.rankings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "own saves" on public.saves;
create policy "own saves" on public.saves for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "follows readable" on public.follows;
drop policy if exists "follow as yourself" on public.follows;
drop policy if exists "unfollow as yourself" on public.follows;
create policy "follows readable" on public.follows for select to authenticated using (true);
create policy "follow as yourself" on public.follows for insert to authenticated with check (follower = (select auth.uid()));
create policy "unfollow as yourself" on public.follows for delete to authenticated using (follower = (select auth.uid()));

grant select on public.gem_stats to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Storage for photos and videos: public to view,
-- each person can only upload into their own folder (<user id>/...).
-- ─────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gem-media', 'gem-media', true, 52428800,
        array['image/jpeg', 'image/png', 'image/heic', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload own gem media" on storage.objects;
drop policy if exists "replace own gem media" on storage.objects;
drop policy if exists "delete own gem media" on storage.objects;
create policy "upload own gem media" on storage.objects for insert to authenticated
  with check (bucket_id = 'gem-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "replace own gem media" on storage.objects for update to authenticated
  using (bucket_id = 'gem-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own gem media" on storage.objects for delete to authenticated
  using (bucket_id = 'gem-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ─────────────────────────────────────────────────────────────
-- Sample gems (same ids as the app's offline sample data).
-- ─────────────────────────────────────────────────────────────

insert into public.gems (id, name, area, city, country, category, tags, tip, base_score, pair_name, pair_distance, pair_query) values
  ('graca-sunset', 'Sunset at Miradouro da Graça', 'Graça', 'Lisbon', 'Portugal', 'Viewpoint', '{"Golden hour","Free","Locals'' spot","Date idea"}',
   'Get there 40 min before sunset. The kiosk has cheap wine and the best seat is the low wall on the left.', 9.4,
   'Fado night in Alfama', '6 min walk', 'fado show Alfama Lisbon'),
  ('manteigaria', 'Pastéis at Manteigaria', 'Chiado', 'Lisbon', 'Portugal', 'Bakery', '{"Cheap","Quick stop","Food"}',
   'Order two. Eat one standing at the counter while it is still warm.', 9.1, null, null, null),
  ('pink-street', 'Pink Street at night', 'Cais do Sodré', 'Lisbon', 'Portugal', 'Nightlife', '{"Night out","With friends"}', null, 8.3, null, null, null),
  ('estufa-fria', 'Estufa Fria', 'Parque Eduardo VII', 'Lisbon', 'Portugal', 'Garden', '{"Rainy day","Hidden","Calm"}',
   'The hot greenhouse in the back is the best part and most people miss it.', 8.8, null, null, null),
  ('cascais-walk', 'Cascais coastal walk', 'Cascais', 'Cascais', 'Portugal', 'Hike', '{"Worth the hike","Free","Golden hour"}',
   'Start at the marina and walk to Boca do Inferno, then keep going if you have time.', 8.9, null, null, null),
  ('lx-factory', 'LX Factory Sunday market', 'Alcântara', 'Lisbon', 'Portugal', 'Market', '{"Weekend","Shopping","With friends"}', null, 8.6, null, null, null),
  ('tram-28', 'Tram 28 at golden hour', 'Alfama', 'Lisbon', 'Portugal', 'Ride', '{"Golden hour","Classic"}',
   'Board at Martim Moniz to get a seat, and go late afternoon when the queue is shorter.', 8.0, null, null, null),
  ('belem-bike', 'Belém riverside bike ride', 'Belém', 'Lisbon', 'Portugal', 'Activity', '{"Active","Free","Date idea"}', null, 7.9, null, null, null)
on conflict (id) do nothing;

insert into public.gem_media (gem_id, position, kind, scene) values
  ('graca-sunset', 0, 'scene', 'sunset'), ('graca-sunset', 1, 'scene', 'river'), ('graca-sunset', 2, 'scene', 'tram'),
  ('manteigaria', 0, 'scene', 'pastry'),
  ('pink-street', 0, 'scene', 'nightlights'),
  ('estufa-fria', 0, 'scene', 'garden'),
  ('cascais-walk', 0, 'scene', 'coast'),
  ('lx-factory', 0, 'scene', 'market'),
  ('tram-28', 0, 'scene', 'tram'),
  ('belem-bike', 0, 'scene', 'river')
on conflict (gem_id, position) do nothing;
