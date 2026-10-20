-- Trust signals on matches: whether the other person shares my email domain
-- (same school / same company) and what kind of verified email they used.
-- Only booleans/kinds are exposed; the domain itself stays private.

create or replace function public.email_kind(p_email text)
returns text
language sql
immutable
as $$
  select case when lower(split_part(p_email, '@', 2)) like '%.edu' then 'school' else 'company' end;
$$;

-- Security definer so it can read profiles (RLS only exposes the caller's own row).
create or replace function public.domain_signals(p_other uuid)
returns table (same_domain boolean, their_email_kind text)
language sql
stable
security definer
set search_path = public
as $$
  select
    lower(split_part(o.email, '@', 2)) = lower(split_part(me.email, '@', 2)),
    public.email_kind(o.email)
  from public.profiles o, public.profiles me
  where o.id = p_other and me.id = auth.uid();
$$;

revoke execute on function public.domain_signals(uuid) from public, anon;
grant execute on function public.domain_signals(uuid) to authenticated;

-- Return type changes, so the function has to be dropped and recreated.
drop function public.find_matches();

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
  same_domain boolean, their_email_kind text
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
    exists (select 1 from public.interests i where i.from_user = f.user_id and i.to_user = auth.uid()),
    coalesce(d.same_domain, false),
    d.their_email_kind
  from flagged f
  left join lateral public.domain_signals(f.user_id) d on true
  where f.t_fits or f.m_fits;
$$;

revoke execute on function public.find_matches() from public, anon;
grant execute on function public.find_matches() to authenticated;
