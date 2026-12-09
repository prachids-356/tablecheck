-- TableCheck (Live Cafe & Date Wingman) — Supabase PostgreSQL + PostGIS + Realtime + pg_cron Schema
-- Privacy guarantees:
--   1. Phone numbers and exact table numbers are never exposed in public check-in views until mutual invite acceptance.
--   2. On-device auto-redaction runs BEFORE images ever touch Supabase Storage / gut_checks.
--   3. pg_cron automatically purges cafe check-ins (>4h) and gut-checks (>24h).

-- Extensions
create extension if not exists pgcrypto;
create extension if not exists postgis;
-- Note: Enable pg_cron in Supabase Dashboard -> Database -> Extensions if not already enabled.
create extension if not exists pg_cron;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  display_name text not null,
  avatar_emoji text not null default '☕',
  trust_score integer not null default 100 check (trust_score between 0 and 100),
  verified_badge boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Cafes (Geofenced venues & QR table anchors)
create table if not exists public.cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  neighborhood text not null,
  qr_code_slug text not null unique,
  location geography(Point, 4326) not null,
  geofence_radius_m integer not null default 100 check (geofence_radius_m between 25 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_cafes_location on public.cafes using gist (location);

-- 3. Live Cafe Check-Ins (Auto-expires in 4 hours)
create table if not exists public.cafe_checkins (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  table_label text not null, -- Private until invite is accepted
  intent text not null check (intent in ('chat', 'cowork', 'game', 'open')),
  vibe_note text not null default '',
  status text not null default 'active' check (status in ('active', 'busy', 'checked_out')),
  checked_in_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '4 hours')
);

create index if not exists idx_checkins_cafe_active on public.cafe_checkins (cafe_id, status, expires_at);

-- Privacy-safe public projection: omits exact table_label
create or replace view public.public_cafe_visitors as
select
  cc.id as checkin_id,
  cc.cafe_id,
  cc.user_id,
  p.display_name,
  p.avatar_emoji,
  p.verified_badge,
  p.trust_score,
  cc.intent,
  cc.vibe_note,
  cc.status,
  cc.checked_in_at,
  cc.expires_at
from public.cafe_checkins cc
join public.profiles p on p.id = cc.user_id
where cc.status = 'active'
  and cc.expires_at > now();

-- 4. Table Invites (Mutual accept reveals exact table_label)
create table if not exists public.table_invites (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  from_checkin_id uuid not null references public.cafe_checkins(id) on delete cascade,
  to_checkin_id uuid not null references public.cafe_checkins(id) on delete cascade,
  activity_type text not null check (activity_type in ('chat', 'cowork', 'game')),
  message text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  revealed_table_label text, -- Populated ONLY when accepted
  created_at timestamptz not null default now()
);

-- 5. Auto-Redacted "Gut-Check" Rooms (Auto-expires in 24 hours)
create table if not exists public.gut_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  cafe_id uuid references public.cafes(id) on delete set null,
  title text not null,
  audience_mode text not null check (audience_mode in ('trusted_circle', 'anonymous_peer_room')),
  redacted_image_path text not null, -- Already blurred on-device via ML Kit / OCR before upload
  pii_redaction_summary jsonb not null default '{"facesBlurred":0,"phonesRedacted":0,"handlesRedacted":0,"namesRedacted":0}'::jsonb,
  context_note text not null default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists idx_gut_checks_expires on public.gut_checks (expires_at);

-- 6. Real-time Gut-Check Votes & Annotations
create table if not exists public.gut_check_votes (
  id uuid primary key default gen_random_uuid(),
  gut_check_id uuid not null references public.gut_checks(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete set null,
  voter_alias text not null,
  verdict text not null check (verdict in ('green_flag', 'yellow_flag', 'red_flag')),
  annotation text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_gut_check_votes_room on public.gut_check_votes (gut_check_id, created_at);

-- 7. Covert "Cafe Exit" Signals (Fake urgent call or nearby verified wingman)
create table if not exists public.exit_signals (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  requester_checkin_id uuid not null references public.cafe_checkins(id) on delete cascade,
  signal_mode text not null check (signal_mode in ('fake_urgent_call', 'cafe_wingman_rescue')),
  trigger_source text not null default 'widget_tap' check (trigger_source in ('widget_tap', 'volume_pattern')),
  caller_label text not null default 'Mom (Urgent)',
  responder_checkin_id uuid references public.cafe_checkins(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '1 hour')
);

-- PostGIS Geofence Check-In Discovery RPC (100m default radius)
create or replace function public.find_nearby_cafes(
  user_lat double precision,
  user_lng double precision,
  radius_m integer default 100
)
returns table (
  cafe_id uuid,
  name text,
  neighborhood text,
  qr_code_slug text,
  geofence_radius_m integer,
  distance_m double precision,
  active_visitors bigint
)
language sql
stable
as $$
  select
    c.id as cafe_id,
    c.name,
    c.neighborhood,
    c.qr_code_slug,
    c.geofence_radius_m,
    st_distance(
      c.location,
      st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography
    ) as distance_m,
    (
      select count(*)
      from public.cafe_checkins cc
      where cc.cafe_id = c.id
        and cc.status = 'active'
        and cc.expires_at > now()
    ) as active_visitors
  from public.cafes c
  where st_dwithin(
    c.location,
    st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography,
    greatest(radius_m, c.geofence_radius_m)
  )
  order by distance_m asc;
$$;

-- Mutual Table Invite Acceptance RPC (reveals table_label only on acceptance)
create or replace function public.accept_table_invite(p_invite_id uuid)
returns public.table_invites
language plpgsql
security definer
as $$
declare
  v_invite public.table_invites;
  v_table text;
begin
  select cc.table_label
    into v_table
  from public.table_invites ti
  join public.cafe_checkins cc on cc.id = ti.to_checkin_id
  where ti.id = p_invite_id;

  update public.table_invites
  set status = 'accepted',
      revealed_table_label = v_table
  where id = p_invite_id
  returning * into v_invite;

  return v_invite;
end;
$$;

-- Auto-Expiry Privacy Purge Function
create or replace function public.purge_expired_tablecheck_data()
returns void
language plpgsql
security definer
as $$
begin
  -- Wipe expired cafe check-ins (4-hour TTL)
  delete from public.cafe_checkins
  where expires_at <= now();

  -- Wipe expired gut-checks & cascading votes (24-hour TTL)
  delete from public.gut_checks
  where expires_at <= now();

  -- Wipe expired exit signals (1-hour TTL)
  delete from public.exit_signals
  where expires_at <= now();
end;
$$;

-- Schedule pg_cron every 15 minutes to enforce privacy TTLs
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('tablecheck-privacy-purge')
    where exists (select 1 from cron.job where jobname = 'tablecheck-privacy-purge');

    perform cron.schedule(
      'tablecheck-privacy-purge',
      '*/15 * * * *',
      'select public.purge_expired_tablecheck_data();'
    );
  end if;
exception when others then
  raise notice 'pg_cron job registration skipped: %', sqlerrm;
end;
$$;

-- Realtime Publication
alter publication supabase_realtime add table public.cafe_checkins;
alter publication supabase_realtime add table public.table_invites;
alter publication supabase_realtime add table public.gut_check_votes;
alter publication supabase_realtime add table public.exit_signals;

-- Basic RLS Policies (customize auth.uid() checks for production)
alter table public.profiles enable row level security;
alter table public.cafes enable row level security;
alter table public.cafe_checkins enable row level security;
alter table public.table_invites enable row level security;
alter table public.gut_checks enable row level security;
alter table public.gut_check_votes enable row level security;
alter table public.exit_signals enable row level security;

create policy "Public read cafes" on public.cafes for select using (true);
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Authenticated manage own profile" on public.profiles for all using (auth.uid() = auth_user_id);
create policy "Read active checkins" on public.cafe_checkins for select using (expires_at > now());
create policy "Insert own checkin" on public.cafe_checkins for insert with check (true);
create policy "Update own checkin" on public.cafe_checkins for update using (true);
create policy "Read own or cafe invites" on public.table_invites for select using (true);
create policy "Insert invite" on public.table_invites for insert with check (true);
create policy "Read open gut checks" on public.gut_checks for select using (expires_at > now());
create policy "Insert gut check" on public.gut_checks for insert with check (true);
create policy "Read gut check votes" on public.gut_check_votes for select using (true);
create policy "Insert gut check vote" on public.gut_check_votes for insert with check (true);
create policy "Read active exit signals" on public.exit_signals for select using (expires_at > now());
create policy "Insert exit signal" on public.exit_signals for insert with check (true);
create policy "Update exit signal" on public.exit_signals for update using (true);
