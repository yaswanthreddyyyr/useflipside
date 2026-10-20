-- Launch readiness: match digests, outcome tracking, public demand stats, admin metrics.

-- ---------------------------------------------------------------------------
-- Profile settings
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column last_digest_at timestamptz,
  add column email_digest boolean not null default true;

-- ---------------------------------------------------------------------------
-- Matching core, parameterised by user. Only reachable through the wrappers
-- below: find_matches() for the signed-in user, find_matches_for() for the
-- server-side digest job (service_role).
-- ---------------------------------------------------------------------------
drop function public.find_matches();

create function public.matches_core(p_uid uuid)
returns table (
  request_id uuid,
  user_id uuid,
  have_label text, have_type text, have_rent integer, have_from date, have_to date,
  want_label text, want_from date, want_to date, max_budget integer,
  notes text,
  theirs_fits_me boolean, theirs_km double precision, theirs_overlap_days integer,
  mine_fits_them boolean, mine_km double precision, mine_overlap_days integer,
  i_am_interested boolean, they_are_interested boolean,
  same_domain boolean, their_email_kind text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select * from public.requests where user_id = p_uid and active
  ),
  my_domain as (
    select lower(split_part(email, '@', 2)) as domain from public.profiles where id = p_uid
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
    where r.active and r.user_id <> p_uid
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
    exists (select 1 from public.interests i where i.from_user = p_uid and i.to_user = f.user_id),
    exists (select 1 from public.interests i where i.from_user = f.user_id and i.to_user = p_uid),
    coalesce(lower(split_part(p.email, '@', 2)) = (select domain from my_domain), false),
    public.email_kind(p.email),
    f.created_at
  from flagged f
  join public.profiles p on p.id = f.user_id
  where f.t_fits or f.m_fits;
$$;

revoke execute on function public.matches_core(uuid) from public, anon, authenticated;

create function public.find_matches()
returns table (
  request_id uuid,
  user_id uuid,
  have_label text, have_type text, have_rent integer, have_from date, have_to date,
  want_label text, want_from date, want_to date, max_budget integer,
  notes text,
  theirs_fits_me boolean, theirs_km double precision, theirs_overlap_days integer,
  mine_fits_them boolean, mine_km double precision, mine_overlap_days integer,
  i_am_interested boolean, they_are_interested boolean,
  same_domain boolean, their_email_kind text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$ select * from public.matches_core(auth.uid()); $$;

revoke execute on function public.find_matches() from public, anon;
grant execute on function public.find_matches() to authenticated;

create function public.find_matches_for(p_uid uuid)
returns table (
  request_id uuid,
  user_id uuid,
  have_label text, have_type text, have_rent integer, have_from date, have_to date,
  want_label text, want_from date, want_to date, max_budget integer,
  notes text,
  theirs_fits_me boolean, theirs_km double precision, theirs_overlap_days integer,
  mine_fits_them boolean, mine_km double precision, mine_overlap_days integer,
  i_am_interested boolean, they_are_interested boolean,
  same_domain boolean, their_email_kind text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$ select * from public.matches_core(p_uid); $$;

revoke execute on function public.find_matches_for(uuid) from public, anon, authenticated;
grant execute on function public.find_matches_for(uuid) to service_role;

-- domain_signals() is superseded by matches_core.
drop function public.domain_signals(uuid);

-- ---------------------------------------------------------------------------
-- Outcomes: "did it work out?" reported by each side of a mutual connection.
-- ---------------------------------------------------------------------------
create table public.outcomes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  other_user uuid not null references public.profiles (id) on delete cascade,
  result text not null check (result in ('swapped', 'subleased', 'no_deal')),
  created_at timestamptz not null default now(),
  primary key (user_id, other_user)
);

alter table public.outcomes enable row level security;

-- Whether the CALLER is mutually connected to `other`. Pinned to auth.uid() so it
-- can't be used to probe connections between two other people.
create function public.is_connected_to(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.interests where from_user = auth.uid() and to_user = other)
     and exists (select 1 from public.interests where from_user = other and to_user = auth.uid());
$$;

revoke execute on function public.is_connected_to(uuid) from public, anon;
grant execute on function public.is_connected_to(uuid) to authenticated;

create policy "outcomes: read own" on public.outcomes
  for select using (user_id = auth.uid());
create policy "outcomes: insert own for connections" on public.outcomes
  for insert with check (user_id = auth.uid() and public.is_connected_to(other_user));
create policy "outcomes: update own for connections" on public.outcomes
  for update using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_connected_to(other_user));

-- my_connections() now also returns my reported outcome for each connection.
drop function public.my_connections();

create function public.my_connections()
returns table (
  user_id uuid,
  email text,
  display_name text,
  org text,
  have_label text, have_from date, have_to date,
  want_label text, want_from date, want_to date,
  connected_at timestamptz,
  my_outcome text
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
    greatest(a.created_at, b.created_at),
    o.result
  from public.interests a
  join public.interests b on b.from_user = a.to_user and b.to_user = a.from_user
  join public.profiles p on p.id = a.to_user
  left join public.requests r on r.user_id = p.id
  left join public.outcomes o on o.user_id = auth.uid() and o.other_user = p.id
  where a.from_user = auth.uid()
  order by 11 desc;
$$;

revoke execute on function public.my_connections() from public, anon;
grant execute on function public.my_connections() to authenticated;

-- Connections that became mutual 14–15 days ago and where the user hasn't
-- reported an outcome yet. Called once a day by the digest job.
create function public.connections_due_for_nudge()
returns table (user_id uuid, email text, other_name text)
language sql
stable
security definer
set search_path = public
as $$
  select me.id, me.email, coalesce(other.display_name, 'your match')
  from public.interests a
  join public.interests b on b.from_user = a.to_user and b.to_user = a.from_user
  join public.profiles me on me.id = a.from_user
  join public.profiles other on other.id = a.to_user
  where greatest(a.created_at, b.created_at) >= now() - interval '15 days'
    and greatest(a.created_at, b.created_at) <  now() - interval '14 days'
    and me.email_digest
    and not exists (select 1 from public.outcomes o where o.user_id = me.id and o.other_user = other.id);
$$;

revoke execute on function public.connections_due_for_nudge() from public, anon, authenticated;
grant execute on function public.connections_due_for_nudge() to service_role;

-- ---------------------------------------------------------------------------
-- Public demand stats (anonymous). Counts under 3 are suppressed so a single
-- person's listing can't be singled out.
-- ---------------------------------------------------------------------------
create function public.public_demand()
returns table (label text, kind text, listings integer)
language sql
stable
security definer
set search_path = public
as $$
  select label, kind, n::integer from (
    select have_label as label, 'have' as kind, count(*) as n
      from public.requests where active and have_label is not null group by have_label
    union all
    select want_label, 'want', count(*)
      from public.requests where active and want_label is not null group by want_label
  ) t
  where n >= 3
  order by n desc;
$$;

grant execute on function public.public_demand() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admin metrics (dashboard / service role only): cumulative totals by week.
-- ---------------------------------------------------------------------------
create view public.admin_metrics as
with weeks as (
  select generate_series(
    date_trunc('week', coalesce((select min(created_at) from public.profiles), now())),
    date_trunc('week', now()),
    interval '1 week'
  ) as week
),
mutual as (
  select least(a.from_user, a.to_user) as u1, greatest(a.from_user, a.to_user) as u2,
         greatest(a.created_at, b.created_at) as at
  from public.interests a
  join public.interests b on b.from_user = a.to_user and b.to_user = a.from_user
  where a.from_user < a.to_user
),
deals as (
  select least(user_id, other_user) as u1, greatest(user_id, other_user) as u2, min(created_at) as at
  from public.outcomes where result in ('swapped', 'subleased')
  group by 1, 2
)
select
  w.week::date as week,
  (select count(*) from public.profiles where created_at < w.week + interval '1 week') as users,
  (select count(distinct lower(split_part(email, '@', 2))) from public.profiles
     where created_at < w.week + interval '1 week') as schools_and_companies,
  (select count(*) from public.requests where created_at < w.week + interval '1 week') as listings,
  (select count(*) from mutual where at < w.week + interval '1 week') as connections,
  (select count(*) from deals where at < w.week + interval '1 week') as deals_reported
from weeks w
order by w.week;

revoke all on public.admin_metrics from anon, authenticated;
