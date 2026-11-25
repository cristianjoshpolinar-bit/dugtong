-- =====================================================================
-- Project DUGTONG — Supabase (PostgreSQL) schema
-- Mirrors src/lib/types.ts. Run in Supabase → SQL Editor when you are
-- ready to move from the local demo store to a real backend.
-- This schema is a starting point and must be security-reviewed before
-- production use.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Enumerations ----------
create type user_role as enum ('resident','vendor','landlord','stakeholder','admin');
create type verification_status as enum ('unverified','pending','verified','rejected');
create type waste_type as enum ('biodegradable','recyclable','residual','special');
create type collection_status as enum ('Scheduled','In Progress','Completed','Delayed','Cancelled');
create type report_status as enum ('Submitted','Under Review','In Progress','Resolved');
create type collection_point_type as enum ('residential','market');
create type competition_category as enum ('residential','market','purok');
create type score_status as enum ('pending','verified','rejected');
create type record_verification as enum ('Verified','For Validation','Unverified');

-- ---------- Reference data ----------
create table puroks (
  id smallint primary key,            -- 0 = Mintal Public Market, 1..24 = Puroks
  name text not null,
  households int default 0
);

create table stakeholder_orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  responsibilities text,
  contact_person text,
  created_at timestamptz default now()
);

-- ---------- Users (linked 1:1 to auth.users) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  role user_role not null default 'resident',       -- effective, verified role
  requested_role user_role,                          -- elevated role awaiting verification
  role_status verification_status not null default 'unverified',
  purok_id smallint references puroks(id),
  establishment text,
  stakeholder_org_id uuid references stakeholder_orgs(id),
  household_size smallint,
  public_alias text,
  collection_point_id uuid,                          -- FK added after collection_points exists
  lang text default 'en',
  notification_prefs jsonb not null default '{}'::jsonb,
  onboarded boolean default false,
  consent_at timestamptz,
  active boolean default true,
  created_at timestamptz default now()
);

create table households (id uuid primary key default gen_random_uuid(), owner_id uuid references profiles(id) on delete cascade, purok_id smallint references puroks(id), members smallint);
create table market_vendors (id uuid primary key default gen_random_uuid(), owner_id uuid references profiles(id) on delete cascade, stall text not null);
create table rental_properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null, purok_id smallint references puroks(id), units int not null default 1,
  created_at timestamptz default now()
);
-- Digital waste card (replaces the physical card). Free for all landlords.
alter table rental_properties add column stay_type text not null default 'long', add column collection_point_id uuid;
create table waste_card_entries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references rental_properties(id) on delete cascade,
  month char(7) not null,                            -- YYYY-MM
  bins_provided boolean, schedule_posted boolean, tenants int, move_ins int, move_outs int, issues text,
  updated_at timestamptz default now(),
  unique (property_id, month)
);
create table renter_orientations (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references rental_properties(id) on delete cascade,
  renter_alias text not null, unit text, move_in_date date, oriented_at timestamptz, acknowledged boolean default false,
  recorded_at timestamptz default now()
);
create table waste_card_inspections (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references rental_properties(id) on delete cascade,
  month char(7) not null, result text not null check (result in ('pass','fail')), notes text, photo_path text,
  inspector_id uuid references profiles(id), at timestamptz default now(),
  unique (property_id, month)
);
create table tenants (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references rental_properties(id) on delete cascade,
  alias text not null, unit text, segregation_compliance smallint default 0, last_inspection timestamptz
);

-- ---------- Collection ----------
create table collection_routes (id uuid primary key default gen_random_uuid(), name text, authority text, geometry jsonb, verified boolean default false);
-- Collection points are also the competing units of the Collection Point Champion Challenge.
create table collection_points (
  id uuid primary key default gen_random_uuid(),
  name text not null, type collection_point_type not null default 'residential',
  purok_id smallint references puroks(id), households_served int default 0,
  lat double precision, lng double precision, verified boolean default false, active boolean default true
);
alter table profiles add constraint profiles_cp_fk foreign key (collection_point_id) references collection_points(id) on delete set null;
alter table rental_properties add constraint rp_cp_fk foreign key (collection_point_id) references collection_points(id) on delete set null;
create table mrf_facilities (id uuid primary key default gen_random_uuid(), name text, description text, lat double precision, lng double precision, verified boolean default false);
create table gis_layers (id uuid primary key default gen_random_uuid(), name text not null, verified boolean default false, geojson jsonb not null, uploaded_by uuid references profiles(id), uploaded_at timestamptz default now());

create table collection_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null, puroks smallint[] not null, waste_type waste_type not null,
  days_of_week smallint[] not null, start_time time not null, end_time time not null,
  authority text not null, route_id uuid references collection_routes(id),
  audience text not null default 'household', published boolean default true, notes text
);
create table collection_events (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references collection_schedules(id) on delete cascade,
  date date not null, status collection_status not null, note text,
  updated_by uuid references profiles(id), updated_at timestamptz default now(),
  unique (schedule_id, date)
);

create table announcements (id uuid primary key default gen_random_uuid(), title text not null, body text not null, priority text default 'normal', puroks smallint[], published_at timestamptz default now(), author_id uuid references profiles(id));

-- ---------- IEC ----------
create table iec_materials (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null, summary jsonb not null, body jsonb not null,   -- {"en": "...", "ceb": "..."}
  category text not null, waste_type waste_type, audience text default 'all',
  published boolean default false, published_at timestamptz, views int default 0,
  author_id uuid references profiles(id)
);

-- ---------- Reports ----------
create table community_reports (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  category text not null, description text not null,
  purok_id smallint references puroks(id), location text, lat double precision, lng double precision,
  photo_path text,                                   -- Supabase Storage path
  reporter_id uuid references profiles(id) on delete set null,
  assigned_org_id uuid references stakeholder_orgs(id),
  status report_status not null default 'Submitted',
  created_at timestamptz default now()
);
create table report_status_history (
  id bigint generated always as identity primary key,
  report_id uuid not null references community_reports(id) on delete cascade,
  status report_status not null, note text, by_id uuid references profiles(id), at timestamptz default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  category text not null, title text not null, body text, link text,
  read boolean default false, created_at timestamptz default now()
);

-- ---------- Competition ----------
create table competition_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null, start_date date not null, end_date date not null check (end_date > start_date),
  status text not null default 'upcoming', rankings_published boolean default false, rewards text,
  criteria jsonb not null default '[]'::jsonb
);
create table competition_milestones (id uuid primary key default gen_random_uuid(), period_id uuid references competition_periods(id) on delete cascade, label text, threshold int not null, badge text);
create table competition_scores (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references competition_periods(id),
  collection_point_id uuid not null references collection_points(id) on delete cascade,
  criterion_id text not null, points int not null,
  status score_status not null default 'pending',
  source text not null, note text,
  created_by uuid references profiles(id), created_at timestamptz default now(),
  verified_by uuid references profiles(id), verified_at timestamptz
);
create table competition_winners (id uuid primary key default gen_random_uuid(), period_id uuid references competition_periods(id), category competition_category, rank smallint, name text, purok_id smallint, points numeric, reward text, declared_at timestamptz default now());

-- Public leaderboard: ONLY verified points, ONLY public-safe columns.
create view leaderboard as
  select c.id, c.name, c.type, c.purok_id, s.period_id, coalesce(sum(s.points),0) as points
  from collection_points c
  left join competition_scores s on s.collection_point_id = c.id and s.status = 'verified'
  where c.active
  group by c.id, s.period_id;

-- ---------- MEL ----------
create table mel_indicators (id uuid primary key default gen_random_uuid(), name text not null, unit text not null, baseline numeric, target numeric, data_source text, responsible text, "group" text);
create table monitoring_records (
  id uuid primary key default gen_random_uuid(),
  indicator_id uuid not null references mel_indicators(id) on delete cascade,
  period text not null, purok_id smallint references puroks(id), value numeric not null,
  verification record_verification default 'For Validation', notes text,
  recorded_by uuid references profiles(id), recorded_at timestamptz default now()
);
create table implementation_updates (id uuid primary key default gen_random_uuid(), org_id uuid references stakeholder_orgs(id), author_id uuid references profiles(id), title text, body text, created_at timestamptz default now());

-- ---------- Revenue ----------
create table subscription_plans (id text primary key, name text, audience text, monthly numeric, annual numeric, features text[]);
create table user_subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid references profiles(id) on delete cascade, plan_id text references subscription_plans(id), billing text, status text, started_at timestamptz default now(), renews_at timestamptz, provider_ref text);
create table sponsorships (id uuid primary key default gen_random_uuid(), sponsor text, campaign text, status text, amount numeric, start_date date);
create table marketplace_listings (id uuid primary key default gen_random_uuid(), seller_id uuid references profiles(id) on delete set null, material text, quantity_kg numeric, price_per_kg numeric, buyer text, status text default 'Open', created_at timestamptz default now());

-- ---------- Audit ----------
create table audit_logs (id bigint generated always as identity primary key, actor_id uuid references profiles(id), action text not null, target text, details text, at timestamptz default now());

-- =====================================================================
-- Row Level Security (examples — extend for every table)
-- =====================================================================
create or replace function is_admin() returns boolean language sql stable security definer as
  $$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active) $$;
create or replace function my_org() returns uuid language sql stable security definer as
  $$ select stakeholder_org_id from profiles where id = auth.uid() and role = 'stakeholder' $$;

alter table profiles enable row level security;
create policy "read own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "update own profile" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid())); -- users cannot change their own role
create policy "admins manage profiles" on profiles for all using (is_admin());

alter table community_reports enable row level security;
create policy "reporter reads own" on community_reports for select using (reporter_id = auth.uid() or is_admin() or assigned_org_id = my_org());
create policy "signed-in users create" on community_reports for insert with check (reporter_id = auth.uid());
create policy "admin/assigned update" on community_reports for update using (is_admin() or assigned_org_id = my_org());

alter table competition_scores enable row level security;
create policy "scores are public" on competition_scores for select using (status = 'verified' or is_admin() or created_by = auth.uid());
create policy "member submits pending claim for own point" on competition_scores for insert with check (status = 'pending' and created_by = auth.uid() and collection_point_id = (select collection_point_id from profiles where id = auth.uid()));
create policy "only admins verify" on competition_scores for update using (is_admin());

alter table notifications enable row level security;
create policy "own notifications" on notifications for all using (user_id = auth.uid());

alter table audit_logs enable row level security;
create policy "admins read audit" on audit_logs for select using (is_admin());

alter table rental_properties enable row level security;
create policy "owner manages property" on rental_properties for all using (owner_id = auth.uid());
alter table tenants enable row level security;
create policy "owner manages tenants" on tenants for all using (property_id in (select id from rental_properties where owner_id = auth.uid()));

alter table waste_card_entries enable row level security;
create policy "owner or admin reads card" on waste_card_entries for select using (is_admin() or property_id in (select id from rental_properties where owner_id = auth.uid()));
create policy "owner writes card" on waste_card_entries for all using (property_id in (select id from rental_properties where owner_id = auth.uid()));
alter table renter_orientations enable row level security;
create policy "owner or admin orientations" on renter_orientations for select using (is_admin() or property_id in (select id from rental_properties where owner_id = auth.uid()));
create policy "owner writes orientations" on renter_orientations for all using (property_id in (select id from rental_properties where owner_id = auth.uid()));
alter table waste_card_inspections enable row level security;
create policy "owner or admin reads inspections" on waste_card_inspections for select using (is_admin() or property_id in (select id from rental_properties where owner_id = auth.uid()));
create policy "only admins inspect" on waste_card_inspections for insert with check (is_admin());
