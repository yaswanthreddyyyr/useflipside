-- Anti-scraping. find_matches() only shows listings that fit the caller's own request, so
-- the way to harvest everyone's listings is to keep moving your request around (hub by hub,
-- with wide dates) and re-read matches. Two limits make that slow and visible:
--   1. Changing where/when you're looking is rate limited (request_edit_log).
--   2. find_matches() returns your best 50, not every listing in range.

-- ---------------------------------------------------------------------------
-- Request edit limit. Only changes that move the search count: places, dates, radius.
-- Notes, rent, budget and the active toggle are free. Creating a listing counts, so
-- delete + recreate can't dodge it. The log outlives the listing (keyed on the profile).
-- ---------------------------------------------------------------------------
create table public.request_edit_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now()
);
create index request_edit_log_user_at on public.request_edit_log (user_id, at);

alter table public.request_edit_log enable row level security;
revoke all on public.request_edit_log from anon, authenticated;

create function public.limit_request_edits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  day_cap constant integer := 5;
  week_cap constant integer := 15;
  last_day integer;
  last_week integer;
begin
  perform pg_advisory_xact_lock(hashtext('request_edit_log:' || new.user_id::text));
  select count(*) filter (where at > now() - interval '1 day'), count(*)
    into last_day, last_week
    from public.request_edit_log
    where user_id = new.user_id and at > now() - interval '7 days';
  -- PT429: PostgREST answers with HTTP 429. saveRequest matches on "this week".
  if last_week >= week_cap then
    raise exception 'Listing change limit reached this week (%)', week_cap using errcode = 'PT429';
  end if;
  if last_day >= day_cap then
    raise exception 'Listing change limit reached today (%)', day_cap using errcode = 'PT429';
  end if;

  insert into public.request_edit_log (user_id) values (new.user_id);
  return null;
end;
$$;

revoke execute on function public.limit_request_edits() from public, anon, authenticated;

-- AFTER, not BEFORE: saveRequest upserts, and an upsert that hits a conflict still fires
-- BEFORE INSERT triggers. AFTER INSERT only fires for rows actually inserted, so an edit
-- is counted once (by the update trigger) and only if it moves the search.
create trigger requests_edit_limit_insert
  after insert on public.requests
  for each row execute function public.limit_request_edits();

create trigger requests_edit_limit_update
  after update on public.requests
  for each row
  when (
    old.have_label is distinct from new.have_label
    or old.have_from is distinct from new.have_from
    or old.have_to is distinct from new.have_to
    or old.want_label is distinct from new.want_label
    or old.want_from is distinct from new.want_from
    or old.want_to is distinct from new.want_to
    or old.want_radius_km is distinct from new.want_radius_km
  )
  execute function public.limit_request_edits();

-- ---------------------------------------------------------------------------
-- Cap matches at the caller's best 50. The score mirrors score() in lib/matching.ts, which
-- still does the final ordering in the app; keep the two in step. Anyone you've connected
-- with or who wants to connect with you is always included, whatever their rank.
-- find_matches_for() (digest, service role only) stays uncapped so new low-ranked matches
-- still get emailed.
-- ---------------------------------------------------------------------------
create or replace function public.find_matches()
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
    select r.want_from, r.want_to, r.want_radius_km, r.max_budget, r.have_rent
    from public.requests r where r.user_id = auth.uid()
  ),
  scored as (
    select
      m.*,
      (case when m.theirs_fits_me and m.mine_fits_them then 100
            when m.theirs_fits_me then 50
            else 40 end)::float8
      + case when m.theirs_fits_me and me.want_from is not null and me.want_to is not null then
          30 * least(1, m.theirs_overlap_days::float8 / (me.want_to - me.want_from + 1))
          + 10 * greatest(0, 1 - coalesce(m.theirs_km, 0) / me.want_radius_km)
          + case when me.max_budget is null or m.have_rent is null then 0
                 when m.have_rent <= me.max_budget then 10 else -10 end
        else 0 end
      + case when m.mine_fits_them and m.want_from is not null and m.want_to is not null then
          15 * least(1, m.mine_overlap_days::float8 / (m.want_to - m.want_from + 1))
          + case when m.max_budget is null or me.have_rent is null then 0
                 when me.have_rent <= m.max_budget then 5 else -5 end
        else 0 end
      + case when m.same_domain then 8 else 0 end
      as score
    from public.matches_core(auth.uid()) m cross join me
  ),
  ranked as (
    select s.*, row_number() over (order by s.score desc, s.created_at desc) as rn from scored s
  )
  select
    request_id, user_id,
    have_label, have_type, have_rent, have_from, have_to,
    want_label, want_from, want_to, max_budget,
    notes,
    theirs_fits_me, theirs_km, theirs_overlap_days,
    mine_fits_them, mine_km, mine_overlap_days,
    i_am_interested, they_are_interested,
    same_domain, their_email_kind,
    created_at
  from ranked
  where rn <= 50 or i_am_interested or they_are_interested;
$$;
