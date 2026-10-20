-- Flipside schema: profiles, housing requests, interests, reports, matching RPCs.

-- ---------------------------------------------------------------------------
-- Allowed email domains (in addition to any *.edu address)
-- ---------------------------------------------------------------------------
create table public.allowed_domains (
  domain text primary key
);

insert into public.allowed_domains (domain) values
  ('microsoft.com'), ('amazon.com'), ('google.com'), ('meta.com'),
  ('apple.com'), ('salesforce.com'), ('tmobile.com'), ('expedia.com'),
  ('nvidia.com'), ('oracle.com');

alter table public.allowed_domains enable row level security;

create or replace function public.email_domain_allowed(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(split_part(p_email, '@', 2)) like '%.edu'
      or exists (
        select 1 from public.allowed_domains
        where domain = lower(split_part(p_email, '@', 2))
      );
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  org text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Create a profile on signup; reject emails outside .edu / allowed company domains.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.email_domain_allowed(new.email) then
    raise exception 'Email domain not allowed: use a .edu or supported company email';
  end if;
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Requests: one per user. "have" = place I can give up, "want" = place I need.
-- Either side may be empty (pure sublease-out / sublease-in), but not both.
-- ---------------------------------------------------------------------------
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,

  have_label text,
  have_lat double precision,
  have_lng double precision,
  have_type text check (have_type in ('room', 'studio', '1br', '2br+', 'other')),
  have_rent integer check (have_rent >= 0),
  have_from date,
  have_to date,

  want_label text,
  want_lat double precision,
  want_lng double precision,
  want_radius_km double precision not null default 8 check (want_radius_km > 0),
  want_from date,
  want_to date,
  max_budget integer check (max_budget >= 0),

  notes text check (char_length(notes) <= 1000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint has_have_or_want check (have_label is not null or want_label is not null),
  constraint have_complete check (
    have_label is null
    or (have_lat is not null and have_lng is not null and have_from is not null
        and have_to is not null and have_to >= have_from)
  ),
  constraint want_complete check (
    want_label is null
    or (want_lat is not null and want_lng is not null and want_from is not null
        and want_to is not null and want_to >= want_from)
  )
);

alter table public.requests enable row level security;

create policy "requests: owner all" on public.requests
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "requests: signed-in users read active" on public.requests
  for select to authenticated using (active);

-- ---------------------------------------------------------------------------
-- Interests: "I'm interested in talking to this person". Mutual => connection.
-- ---------------------------------------------------------------------------
create table public.interests (
  from_user uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user),
  check (from_user <> to_user)
);

alter table public.interests enable row level security;

create policy "interests: insert own" on public.interests
  for insert with check (from_user = auth.uid());
create policy "interests: read involving me" on public.interests
  for select using (from_user = auth.uid() or to_user = auth.uid());
create policy "interests: delete own" on public.interests
  for delete using (from_user = auth.uid());

-- ---------------------------------------------------------------------------
-- Reports (reviewed manually in the Supabase dashboard)
-- ---------------------------------------------------------------------------
create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reported_user uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "reports: insert own" on public.reports
  for insert with check (reporter = auth.uid());

-- ---------------------------------------------------------------------------
-- Matching
-- ---------------------------------------------------------------------------
create or replace function public.km_between(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision
)
returns double precision
language sql
immutable
as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

create or replace function public.overlap_days(a_from date, a_to date, b_from date, b_to date)
returns integer
language sql
immutable
as $$
  select greatest(0, least(a_to, b_to) - greatest(a_from, b_from) + 1);
$$;

-- Candidates for the caller's request. Scoring/ranking happens in lib/matching.ts.
--   theirs_fits_me: their "have" is inside my "want" radius with overlapping dates
--   mine_fits_them: my "have" is inside their "want" radius with overlapping dates
create or replace function public.find_matches()
returns table (
  request_id uuid,
  user_id uuid,
  have_label text, have_type text, have_rent integer, have_from date, have_to date,
  want_label text, want_from date, want_to date, max_budget integer,
  notes text,
  theirs_fits_me boolean, theirs_km double precision, theirs_overlap_days integer,
  mine_fits_them boolean, mine_km double precision, mine_overlap_days integer,
  i_am_interested boolean, they_are_interested boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  with me as (
    select * from public.requests where user_id = auth.uid() and active
  ),
  cand as (
    select
      r.*,
      case when me.want_label is not null and r.have_label is not null
        then public.km_between(me.want_lat, me.want_lng, r.have_lat, r.have_lng) end as t_km,
      case when me.want_label is not null and r.have_label is not null
        then public.overlap_days(me.want_from, me.want_to, r.have_from, r.have_to) end as t_days,
      me.want_radius_km as my_radius,
      case when r.want_label is not null and me.have_label is not null
        then public.km_between(r.want_lat, r.want_lng, me.have_lat, me.have_lng) end as m_km,
      case when r.want_label is not null and me.have_label is not null
        then public.overlap_days(r.want_from, r.want_to, me.have_from, me.have_to) end as m_days
    from public.requests r, me
    where r.active and r.user_id <> auth.uid()
  ),
  flagged as (
    select
      c.*,
      coalesce(c.t_km <= c.my_radius and c.t_days > 0, false) as t_fits,
      coalesce(c.m_km <= c.want_radius_km and c.m_days > 0, false) as m_fits
    from cand c
  )
  select
    f.id, f.user_id,
    f.have_label, f.have_type, f.have_rent, f.have_from, f.have_to,
    f.want_label, f.want_from, f.want_to, f.max_budget,
    f.notes,
    f.t_fits, f.t_km, f.t_days,
    f.m_fits, f.m_km, f.m_days,
    exists (select 1 from public.interests i where i.from_user = auth.uid() and i.to_user = f.user_id),
    exists (select 1 from public.interests i where i.from_user = f.user_id and i.to_user = auth.uid())
  from flagged f
  where f.t_fits or f.m_fits;
$$;

-- Contact details for people with mutual interest only.
create or replace function public.my_connections()
returns table (
  user_id uuid,
  email text,
  display_name text,
  org text,
  have_label text, have_from date, have_to date,
  want_label text, want_from date, want_to date,
  connected_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id, p.email, p.display_name, p.org,
    r.have_label, r.have_from, r.have_to,
    r.want_label, r.want_from, r.want_to,
    greatest(a.created_at, b.created_at)
  from public.interests a
  join public.interests b on b.from_user = a.to_user and b.to_user = a.from_user
  join public.profiles p on p.id = a.to_user
  left join public.requests r on r.user_id = p.id
  where a.from_user = auth.uid()
  order by 11 desc;
$$;

revoke execute on function public.my_connections() from public, anon;
revoke execute on function public.find_matches() from public, anon;
grant execute on function public.my_connections() to authenticated;
grant execute on function public.find_matches() to authenticated;
