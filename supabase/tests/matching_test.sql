-- Run after auth_shim.sql and migrations. Raises on any failed assertion.
\set ON_ERROR_STOP on

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@tamu.edu'),
  ('00000000-0000-0000-0000-00000000000b', 'b@uw.edu'),
  ('00000000-0000-0000-0000-00000000000c', 'c@microsoft.com'),
  ('00000000-0000-0000-0000-00000000000d', 'd@nyu.edu'),
  ('00000000-0000-0000-0000-00000000000e', 'e@stanford.edu'),
  ('00000000-0000-0000-0000-00000000000f', 'f@tamu.edu');

-- Disallowed domain must be rejected.
do $$ begin
  insert into auth.users (email) values ('x@gmail.com');
  raise exception 'FAIL: gmail signup was allowed';
exception when others then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;

-- Helper to act as a user.
create function pg_temp.act_as(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u, false);
  execute 'set role authenticated';
end $$;

-- A: has Redmond-Overlake, needs Bellevue Downtown (the founder's situation)
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, have_label, have_lat, have_lng, have_type, have_rent, have_from, have_to,
                      want_label, want_lat, want_lng, want_from, want_to, max_budget)
values ('00000000-0000-0000-0000-00000000000a', 'Redmond – Overlake', 47.6297, -122.1424, 'studio', 1900,
        '2026-05-15', '2026-08-31', 'Bellevue – Downtown', 47.6145, -122.1927, '2026-05-15', '2026-08-31', 2200);
reset role;

-- B: has Bellevue Downtown, needs Redmond MSFT -> perfect swap with A
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, have_label, have_lat, have_lng, have_type, have_rent, have_from, have_to,
                      want_label, want_lat, want_lng, want_from, want_to)
values ('00000000-0000-0000-0000-00000000000b', 'Bellevue – Downtown', 47.6145, -122.1927, '1br', 2100,
        '2026-06-01', '2026-08-31', 'Redmond – Microsoft campus', 47.6423, -122.1391, '2026-06-01', '2026-08-31');
reset role;

-- C: leaving Bellevue Factoria, needs nothing -> A could move in
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
values ('00000000-0000-0000-0000-00000000000c', 'Bellevue – Factoria', 47.5779, -122.1690, '2026-06-01', '2026-08-15');
reset role;

-- D: needs Redmond but in winter -> no date overlap with A
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, want_label, want_lat, want_lng, want_from, want_to)
values ('00000000-0000-0000-0000-00000000000d', 'Redmond – Overlake', 47.6297, -122.1424, '2027-01-05', '2027-03-31');
reset role;

-- E: San Francisco, unrelated
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
values ('00000000-0000-0000-0000-00000000000e', 'San Francisco – SoMa', 37.7785, -122.4056, '2026-05-15', '2026-08-31');
reset role;

-- F: same school as A (tamu.edu), leaving Bellevue Crossroads -> A could move in
-- Listings are written by the server (service role), not by users directly.
set role service_role;
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
values ('00000000-0000-0000-0000-00000000000f', 'Bellevue – Crossroads', 47.6185, -122.1297, '2026-05-20', '2026-08-31');
reset role;

-- Matches for A
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select have_label, theirs_fits_me, round(theirs_km::numeric, 1) as km, theirs_overlap_days,
       mine_fits_them, mine_overlap_days
from find_matches() order by have_label;

do $$
declare n int; b record; c record;
begin
  select count(*) into n from find_matches();
  if n <> 3 then raise exception 'FAIL: expected 3 matches for A, got %', n; end if;
  select * into b from find_matches() where user_id = '00000000-0000-0000-0000-00000000000b';
  if not (b.theirs_fits_me and b.mine_fits_them) then raise exception 'FAIL: A<->B should be a swap'; end if;
  if b.theirs_overlap_days <> 92 then raise exception 'FAIL: A<->B overlap should be 92, got %', b.theirs_overlap_days; end if;
  select * into c from find_matches() where user_id = '00000000-0000-0000-0000-00000000000c';
  if not c.theirs_fits_me or c.mine_fits_them then raise exception 'FAIL: A<-C should be move_in only'; end if;
  if b.same_domain or b.their_email_kind <> 'school' then raise exception 'FAIL: B is a different school'; end if;
  if c.same_domain or c.their_email_kind <> 'company' then raise exception 'FAIL: C is a company email'; end if;
  if not (select same_domain from find_matches() where user_id = '00000000-0000-0000-0000-00000000000f') then
    raise exception 'FAIL: F should be same school as A';
  end if;
end $$;

-- Signed-in users can't run matching on behalf of someone else.
do $$ begin
  perform * from find_matches_for('00000000-0000-0000-0000-00000000000b');
  raise exception 'FAIL: authenticated called find_matches_for';
exception when insufficient_privilege then null;
end $$;

-- A cannot see anyone's email directly, and has no connections yet.
do $$ declare n int; begin
  select count(*) into n from profiles;
  if n <> 1 then raise exception 'FAIL: A can see % profiles (expected only own)', n; end if;
  select count(*) into n from my_connections();
  if n <> 0 then raise exception 'FAIL: connections before any interest'; end if;
end $$;

-- A cannot write requests at all, not even their own (the server does that).
do $$ begin
  update requests set notes = 'hacked' where user_id = '00000000-0000-0000-0000-00000000000b';
  raise exception 'FAIL: A updated a request directly';
exception when insufficient_privilege then null;
end $$;

-- A cannot fake interest from B.
do $$ begin
  insert into interests (from_user, to_user) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
  raise exception 'FAIL: forged interest allowed';
exception when insufficient_privilege then null;
end $$;

-- One-sided interest: still no contact reveal.
insert into interests (to_user) values ('00000000-0000-0000-0000-00000000000b');
do $$ begin
  if (select count(*) from my_connections()) <> 0 then raise exception 'FAIL: one-sided interest revealed contact'; end if;
end $$;
reset role;

-- B sees A is interested, reciprocates -> both see each other's email.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
do $$ begin
  if not (select they_are_interested from find_matches() where user_id = '00000000-0000-0000-0000-00000000000a') then
    raise exception 'FAIL: B should see A is interested';
  end if;
end $$;
insert into interests (to_user) values ('00000000-0000-0000-0000-00000000000a');
do $$ begin
  if (select email from my_connections()) <> 'a@tamu.edu' then raise exception 'FAIL: B should see A''s email'; end if;
end $$;
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$ begin
  if (select email from my_connections()) <> 'b@uw.edu' then raise exception 'FAIL: A should see B''s email'; end if;
end $$;
reset role;

-- Anon can't call matching.
set role anon;
do $$ begin
  perform * from find_matches();
  raise exception 'FAIL: anon called find_matches';
exception when insufficient_privilege then null;
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Launch features (0003)
-- ---------------------------------------------------------------------------

-- Outcomes: only for mutual connections, only your own rows.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into outcomes (other_user, result) values ('00000000-0000-0000-0000-00000000000b', 'swapped');
do $$ begin
  insert into outcomes (other_user, result) values ('00000000-0000-0000-0000-00000000000c', 'swapped');
  raise exception 'FAIL: outcome recorded for a non-connection';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  if (select my_outcome from my_connections()) <> 'swapped' then raise exception 'FAIL: my_outcome not returned'; end if;
end $$;
-- is_connected_to only answers for the caller.
do $$ begin
  if not is_connected_to('00000000-0000-0000-0000-00000000000b') then raise exception 'FAIL: A should be connected to B'; end if;
  if is_connected_to('00000000-0000-0000-0000-00000000000c') then raise exception 'FAIL: A is not connected to C'; end if;
end $$;
-- An outcome can't be re-pointed at someone you're not connected to.
do $$ begin
  update outcomes set other_user = '00000000-0000-0000-0000-00000000000c'
  where other_user = '00000000-0000-0000-0000-00000000000b';
  raise exception 'FAIL: outcome re-pointed at a non-connection';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform * from admin_metrics;
  raise exception 'FAIL: authenticated read admin_metrics';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform * from connections_due_for_nudge();
  raise exception 'FAIL: authenticated called connections_due_for_nudge';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Public demand hides counts under 3, then shows them once there are 3.
set role anon;
do $$ begin
  if (select count(*) from public_demand()) <> 0 then raise exception 'FAIL: small counts leaked'; end if;
end $$;
reset role;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000011', 'g@uw.edu'),
  ('00000000-0000-0000-0000-000000000012', 'h@uw.edu');
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to) values
  ('00000000-0000-0000-0000-000000000011', 'Bellevue – Downtown', 47.6145, -122.1927, '2026-06-01', '2026-08-31'),
  ('00000000-0000-0000-0000-000000000012', 'Bellevue – Downtown', 47.6145, -122.1927, '2026-06-01', '2026-08-31');
set role anon;
do $$ begin
  if (select listings from public_demand() where label = 'Bellevue – Downtown' and kind = 'have') <> 3 then
    raise exception 'FAIL: public_demand should show 3 Bellevue listings';
  end if;
  if (select count(*) from public_demand()) <> 1 then raise exception 'FAIL: other small counts leaked'; end if;
end $$;
reset role;

-- Service role (digest job): matching for any user, nudges, metrics.
set role service_role;
do $$ begin
  if (select count(*) from find_matches_for('00000000-0000-0000-0000-00000000000a')) <> 5 then
    raise exception 'FAIL: find_matches_for(A) expected 5, got %', (select count(*) from find_matches_for('00000000-0000-0000-0000-00000000000a'));
  end if;
end $$;
reset role;

update interests set created_at = now() - interval '14 days 6 hours'
where from_user in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
set role service_role;
do $$ begin
  -- A already reported an outcome; only B should be nudged.
  if (select array_agg(email) from connections_due_for_nudge()) <> array['b@uw.edu'] then
    raise exception 'FAIL: nudge list wrong: %', (select array_agg(email) from connections_due_for_nudge());
  end if;
end $$;
reset role;

do $$ declare m record; begin
  select * into m from admin_metrics order by week desc limit 1;
  if m.users <> 8 or m.connections <> 1 or m.deals_reported <> 1 then
    raise exception 'FAIL: admin_metrics wrong: %', m;
  end if;
end $$;

-- Regression guard: every SECURITY DEFINER function in public that the API roles can
-- call must be on this list. A new function without a revoke fails here.
do $$ declare leaked text;
begin
  select string_agg(r.rolname || ':' || p.proname, ', ' order by r.rolname, p.proname) into leaked
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
  cross join (values ('anon'), ('authenticated')) as r(rolname)
  where p.prosecdef
    and has_function_privilege(r.rolname, p.oid, 'execute')
    and (r.rolname, p.proname) not in (
      ('anon', 'email_domain_allowed'), ('anon', 'public_demand'),
      ('authenticated', 'email_domain_allowed'), ('authenticated', 'public_demand'),
      ('authenticated', 'find_matches'), ('authenticated', 'my_connections'),
      ('authenticated', 'is_connected_to'),
      ('anon', 'handle_new_user'), ('authenticated', 'handle_new_user')  -- trigger function, not callable via the API
    );
  if leaked is not null then raise exception 'FAIL: privileged functions exposed to API roles: %', leaked; end if;
end $$;

-- ---------------------------------------------------------------------------
-- Abuse hardening (0004)
-- ---------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

-- Verified email is server-owned: no spoofing "Same company" or redirecting our emails.
do $$ begin
  update profiles set email = 'ceo@microsoft.com' where id = auth.uid();
  raise exception 'FAIL: user changed their profile email';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update profiles set last_digest_at = now() where id = auth.uid();
  raise exception 'FAIL: user changed last_digest_at';
exception when insufficient_privilege then null;
end $$;

-- Display fields are editable, but not as a phishing channel.
update profiles set display_name = 'Ana María', org = 'Microsoft intern · Texas A&M' where id = auth.uid();
do $$ declare bad text; begin
  foreach bad in array array[
    'Verify at evil.example.com', 'see https://x.io', 'Ana' || chr(10) || 'Click here',
    'ana@gmail.com', 'WhatsApp Ana', 'call me 555 123 4567', repeat('a', 41)
  ] loop
    begin
      update profiles set display_name = bad where id = auth.uid();
      raise exception 'FAIL: display_name allowed: %', bad;
    exception when check_violation then null;
    end;
  end loop;
end $$;

-- Listings: no direct writes, and other people's listings are not readable in bulk.
do $$ begin
  insert into requests (user_id, want_label, want_lat, want_lng, want_from, want_to)
  values (auth.uid(), 'DM me for cheap rooms', 0, 0, '2026-06-01', '2026-08-31');
  raise exception 'FAIL: user inserted a request directly';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  if (select count(*) from requests) <> 1 then
    raise exception 'FAIL: A can read % requests directly (expected only own)', (select count(*) from requests);
  end if;
end $$;

-- Internal tables are invisible to users.
do $$ begin
  perform * from interest_log;
  raise exception 'FAIL: authenticated read interest_log';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform * from notices;
  raise exception 'FAIL: authenticated read notices';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform claim_notice('interest', auth.uid(), '00000000-0000-0000-0000-00000000000c');
  raise exception 'FAIL: authenticated called claim_notice';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Notes can't carry contact details (the server writes them, the DB still checks).
set role service_role;
do $$ declare bad text; begin
  foreach bad in array array[
    'Text me at (206) 555-0142', 'email me: jo@gmail.com', 'telegram @jo_rentals', 'more pics at www.example.com',
    'whatsapp only', 'check rentfast.co for photos', 'IG @jo.rentals', 'Reach me +44 20 7946 0958'
  ] loop
    begin
      update requests set notes = bad where user_id = '00000000-0000-0000-0000-00000000000c';
      raise exception 'FAIL: notes allowed: %', bad;
    exception when check_violation then null;
    end;
  end loop;
end $$;
-- ...without tripping on ordinary listing notes.
update requests set notes = 'Furnished, 2 min to the 545 bus. Jun 1 - Aug 21, $1,250/mo incl. utilities. St. Louis native, no pets. Available 2026-06-01.'
where user_id = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  update requests set want_radius_km = 5000 where user_id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'FAIL: 5000 km radius allowed';
exception when check_violation then null;
end $$;
reset role;

-- Changing the sign-in email re-applies the domain rule and keeps profiles in sync.
do $$ begin
  update auth.users set email = 'a@gmail.com' where id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'FAIL: auth email changed to gmail';
exception when others then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;
update auth.users set email = 'a.new@tamu.edu' where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  if (select email from profiles where id = '00000000-0000-0000-0000-00000000000a') <> 'a.new@tamu.edu' then
    raise exception 'FAIL: profiles.email not synced';
  end if;
end $$;

-- Connect rate limit: a new account gets 20 new people a day; Undo + Connect doesn't reset it.
insert into auth.users (id, email)
select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid, 'spam' || n || '@uw.edu'
from generate_series(0, 21) n;
select pg_temp.act_as('00000000-0000-0000-0001-000000000000');
insert into interests (to_user)
select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid from generate_series(1, 20) n;
do $$ begin
  insert into interests (to_user) values ('00000000-0000-0000-0001-000000000021');
  raise exception 'FAIL: 21st connect allowed for a new account';
exception when sqlstate 'PT429' then null;
end $$;
delete from interests where to_user = '00000000-0000-0000-0001-000000000001';
do $$ begin
  insert into interests (to_user) values ('00000000-0000-0000-0001-000000000021');
  raise exception 'FAIL: Undo freed up a connect';
exception when sqlstate 'PT429' then null;
end $$;
-- Reconnecting with someone already contacted is fine.
insert into interests (to_user) values ('00000000-0000-0000-0001-000000000001');
reset role;

-- Notifications go out once per (from, to), and once per pair for matches.
set role service_role;
do $$ begin
  if not claim_notice('interest', '00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e') then
    raise exception 'FAIL: first interest notice not claimed';
  end if;
  if claim_notice('interest', '00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e') then
    raise exception 'FAIL: interest notice claimed twice';
  end if;
  if not claim_notice('match', '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000d') then
    raise exception 'FAIL: first match notice not claimed';
  end if;
  if claim_notice('match', '00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e') then
    raise exception 'FAIL: match notice claimed twice (reverse order)';
  end if;
end $$;
reset role;

-- Allowed domains: company list (0005), exact matching, and no public email providers.
do $$
declare d text;
begin
  if not email_domain_allowed('intern@t-mobile.com') then raise exception 'FAIL: t-mobile.com rejected'; end if;
  if not email_domain_allowed('Intern@GS.com') then raise exception 'FAIL: domain check is case-sensitive'; end if;
  if email_domain_allowed('intern@tmobile.com') then raise exception 'FAIL: tmobile.com still allowed'; end if;
  if email_domain_allowed('x@mail.google.com') then raise exception 'FAIL: company subdomain allowed'; end if;
  if email_domain_allowed('x@notgoogle.com') then raise exception 'FAIL: suffix match on company domain'; end if;
  -- Anyone can get an address at these, so none may ever be allowed.
  foreach d in array array[
    'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
    'yahoo.com', 'ymail.com', 'aol.com', 'icloud.com', 'me.com', 'mac.com',
    'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'zoho.com', 'yandex.com',
    'comcast.net', 'att.net', 'verizon.net', 'sbcglobal.net', 'bloomberg.net'
  ] loop
    if email_domain_allowed('x@' || d) then raise exception 'FAIL: public email provider % allowed', d; end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Anti-scraping (0006)
-- ---------------------------------------------------------------------------

-- Edit limit: G created a listing above (1). Four search-moving edits are fine, the sixth change isn't.
set role service_role;
update requests set have_from = '2026-06-02' where user_id = '00000000-0000-0000-0000-000000000011';
update requests set have_to = '2026-08-30' where user_id = '00000000-0000-0000-0000-000000000011';
update requests set have_label = 'Seattle – Downtown', have_lat = 47.6062, have_lng = -122.3321
  where user_id = '00000000-0000-0000-0000-000000000011';
update requests set have_label = 'Kirkland', have_lat = 47.6769, have_lng = -122.2060
  where user_id = '00000000-0000-0000-0000-000000000011';
do $$ begin
  update requests set have_label = 'Bothell', have_lat = 47.7623, have_lng = -122.2054
    where user_id = '00000000-0000-0000-0000-000000000011';
  raise exception 'FAIL: 6th listing change in a day allowed';
exception when sqlstate 'PT429' then null;
end $$;
-- Edits that don't move the search are still fine, including through an upsert
-- (an upsert fires BEFORE INSERT triggers even when it updates).
update requests set notes = 'Quiet, furnished', have_rent = 1500, active = false
  where user_id = '00000000-0000-0000-0000-000000000011';
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to, notes)
values ('00000000-0000-0000-0000-000000000011', 'Kirkland', 47.6769, -122.2060, '2026-06-02', '2026-08-30', 'Upserted')
on conflict (user_id) do update set notes = excluded.notes;
-- Delete + recreate doesn't reset it.
delete from requests where user_id = '00000000-0000-0000-0000-000000000011';
do $$ begin
  insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
  values ('00000000-0000-0000-0000-000000000011', 'Bothell', 47.7623, -122.2054, '2026-06-01', '2026-08-31');
  raise exception 'FAIL: delete + recreate dodged the edit limit';
exception when sqlstate 'PT429' then null;
end $$;
reset role;

-- Weekly cap: H made 13 changes earlier in the week plus its listing today (14). One more, then no.
insert into request_edit_log (user_id, at)
select '00000000-0000-0000-0000-000000000012', now() - interval '3 days' from generate_series(1, 13);
set role service_role;
update requests set have_to = '2026-08-30' where user_id = '00000000-0000-0000-0000-000000000012';
do $$ begin
  update requests set have_to = '2026-08-29' where user_id = '00000000-0000-0000-0000-000000000012';
  raise exception 'FAIL: 16th listing change in a week allowed';
exception when sqlstate 'PT429' then null;
end $$;
reset role;

do $$ begin
  if (select count(*) from request_edit_log where user_id = '00000000-0000-0000-0000-000000000011') <> 5 then
    raise exception 'FAIL: G edit log should have 5 rows, has %',
      (select count(*) from request_edit_log where user_id = '00000000-0000-0000-0000-000000000011');
  end if;
end $$;

-- Users can't see or clear the edit log.
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
do $$ begin
  delete from request_edit_log;
  raise exception 'FAIL: authenticated touched request_edit_log';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Result cap: 60 more places in Bellevue Downtown fit A. A sees the best 50, plus a weak
-- match who wants to connect, but not an equally weak one who doesn't.
insert into auth.users (id, email)
select ('00000000-0000-0000-0002-' || lpad(n::text, 12, '0'))::uuid, 'lister' || n || '@uw.edu'
from generate_series(1, 60) n;
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
select ('00000000-0000-0000-0002-' || lpad(n::text, 12, '0'))::uuid, 'Bellevue – Downtown', 47.6145, -122.1927,
       case when n <= 58 then '2026-05-15'::date else '2026-08-31'::date end, '2026-08-31'
from generate_series(1, 60) n;
select pg_temp.act_as('00000000-0000-0000-0002-000000000059');
insert into interests (to_user) values ('00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$ begin
  if (select count(*) from find_matches()) <> 51 then
    raise exception 'FAIL: find_matches cap: expected 51, got %', (select count(*) from find_matches());
  end if;
  if not exists (select 1 from find_matches() where user_id = '00000000-0000-0000-0002-000000000059') then
    raise exception 'FAIL: low-ranked person who wants to connect was capped out';
  end if;
  if exists (select 1 from find_matches() where user_id = '00000000-0000-0000-0002-000000000060') then
    raise exception 'FAIL: weakest match made the top 50';
  end if;
  -- B is a perfect swap and must survive the cap.
  if not exists (select 1 from find_matches() where user_id = '00000000-0000-0000-0000-00000000000b') then
    raise exception 'FAIL: best match B was capped out';
  end if;
end $$;
reset role;
-- The digest still sees everything.
set role service_role;
do $$ begin
  if (select count(*) from find_matches_for('00000000-0000-0000-0000-00000000000a')) < 60 then
    raise exception 'FAIL: find_matches_for should not be capped';
  end if;
end $$;
reset role;

select 'ALL SQL TESTS PASSED' as result;
