-- Abuse hardening. Supabase grants the API roles full table access by default and RLS
-- only limits which ROWS they touch, so a signed-in user calling PostgREST directly could
-- rewrite any column of their own rows. Lock writes down to what the app actually needs.

-- ---------------------------------------------------------------------------
-- Contact details in free text. Contact info is only shared on a mutual connect;
-- this keeps people from routing around that (and scammers off-platform).
-- ---------------------------------------------------------------------------
create function public.has_contact_info(t text)
returns boolean
language sql
immutable
as $$
  select t ~* '(https?://|www\.)'                                          -- links
      or t ~* '[^[:space:]@]+@[^[:space:]@]+\.[a-z]{2,}'                     -- emails
      or t ~* '(^|[[:space:]])@[a-z0-9_.]{3,}'                              -- @handles
      or t ~* '\m[a-z0-9-]+\.(com|net|org|io|co|me|ly|app|xyz|info|biz|link|site|online|us|gg|to)\M'
      or t ~  '([0-9][[:space:]().-]*){10,}'                                -- phone numbers
      or t ~* '\m(whats[[:space:]]?app|telegram|wechat|snapchat|instagram|discord|kik)\M'
      or t ~* '\m(text|call|dm|email|e-mail|message|contact|reach)[[:space:]]+me\M';
$$;

-- ---------------------------------------------------------------------------
-- Profiles: users may edit their display fields and email preference only.
-- email, created_at and last_digest_at are server-owned. (Before this, a user could
-- set their email to someone@microsoft.com and get the "Same company" badge.)
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, org, email_digest) on public.profiles to authenticated;

-- Names are pasted into notification emails sent from our domain, so no links,
-- contact details or line breaks. NOT VALID: enforced on writes, existing rows untouched.
alter table public.profiles
  add constraint profiles_display_name_clean check (
    display_name is null
    or (char_length(display_name) <= 40 and display_name !~ '[\r\n]' and not public.has_contact_info(display_name))
  ) not valid,
  add constraint profiles_org_clean check (
    org is null
    or (char_length(org) <= 60 and org !~ '[\r\n]' and not public.has_contact_info(org))
  ) not valid;

-- Keep profiles.email in step with the sign-in email, and re-apply the domain rule
-- (handle_new_user only runs on signup).
create function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is null then
    return new;
  end if;
  if not public.email_domain_allowed(new.email) then
    raise exception 'Email domain not allowed: use a .edu or supported company email';
  end if;
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

revoke execute on function public.handle_user_email_change() from public, anon, authenticated;

create trigger on_auth_user_email_changed
  before update of email on auth.users
  for each row when (new.email is distinct from old.email)
  execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------
-- Requests: written only by the saveRequest server action (service role), which
-- resolves places against the place index. Users can still read and delete their own.
-- Other people's listings are only reachable through find_matches().
-- ---------------------------------------------------------------------------
revoke insert, update on public.requests from anon, authenticated;
drop policy "requests: signed-in users read active" on public.requests;

alter table public.requests
  add constraint requests_radius_max check (want_radius_km <= 50) not valid,
  add constraint requests_labels_length check (
    char_length(coalesce(have_label, '')) <= 120 and char_length(coalesce(want_label, '')) <= 120
  ) not valid,
  add constraint requests_notes_no_contact check (notes is null or not public.has_contact_info(notes)) not valid;

-- ---------------------------------------------------------------------------
-- Connect rate limit. interest_log remembers every person you've ever reached out to,
-- so Undo + Connect can't be used to dodge the cap. New accounts get a lower cap.
-- ---------------------------------------------------------------------------
create table public.interest_log (
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  first_at timestamptz not null default now(),
  primary key (from_user, to_user)
);

alter table public.interest_log enable row level security;
revoke all on public.interest_log from anon, authenticated;

insert into public.interest_log (from_user, to_user, first_at)
select from_user, to_user, created_at from public.interests;

create function public.limit_new_interests()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cap integer;
  recent integer;
begin
  -- Reconnecting with someone you've already reached out to doesn't count.
  if exists (select 1 from public.interest_log where from_user = new.from_user and to_user = new.to_user) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('interest_log:' || new.from_user::text));
  select case when p.created_at > now() - interval '7 days' then 20 else 50 end
    into cap from public.profiles p where p.id = new.from_user;
  select count(*) into recent
    from public.interest_log where from_user = new.from_user and first_at > now() - interval '1 day';
  if recent >= cap then
    -- PT429: PostgREST answers with HTTP 429.
    raise exception 'Connect limit reached (% per day)', cap using errcode = 'PT429';
  end if;

  insert into public.interest_log (from_user, to_user) values (new.from_user, new.to_user);
  return new;
end;
$$;

revoke execute on function public.limit_new_interests() from public, anon, authenticated;

create trigger interests_rate_limit
  before insert on public.interests
  for each row execute function public.limit_new_interests();

-- ---------------------------------------------------------------------------
-- Notification dedupe: each "wants to connect" email goes out once per (from, to),
-- and each "it's a match" email once per pair, however often someone toggles.
-- ---------------------------------------------------------------------------
create table public.notices (
  kind text not null check (kind in ('interest', 'match')),
  a uuid not null references public.profiles (id) on delete cascade,
  b uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (kind, a, b)
);

alter table public.notices enable row level security;
revoke all on public.notices from anon, authenticated;

insert into public.notices (kind, a, b, sent_at)
select 'interest', from_user, to_user, created_at from public.interests;
insert into public.notices (kind, a, b, sent_at)
select 'match', a.from_user, a.to_user, greatest(a.created_at, b.created_at)
from public.interests a
join public.interests b on b.from_user = a.to_user and b.to_user = a.from_user
where a.from_user < a.to_user;

-- True the first time a notice is claimed, false after. Match notices are keyed by
-- the unordered pair.
create function public.claim_notice(p_kind text, p_from uuid, p_to uuid)
returns boolean
language sql
volatile
set search_path = public
as $$
  with ins as (
    insert into public.notices (kind, a, b)
    values (
      p_kind,
      case when p_kind = 'match' then least(p_from, p_to) else p_from end,
      case when p_kind = 'match' then greatest(p_from, p_to) else p_to end
    )
    on conflict do nothing
    returning 1
  )
  select exists (select 1 from ins);
$$;

revoke execute on function public.claim_notice(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_notice(text, uuid, uuid) to service_role;
