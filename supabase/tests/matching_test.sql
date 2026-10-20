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
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into requests (user_id, have_label, have_lat, have_lng, have_type, have_rent, have_from, have_to,
                      want_label, want_lat, want_lng, want_from, want_to, max_budget)
values ('00000000-0000-0000-0000-00000000000a', 'Redmond – Overlake', 47.6297, -122.1424, 'studio', 1900,
        '2026-05-15', '2026-08-31', 'Bellevue – Downtown', 47.6145, -122.1927, '2026-05-15', '2026-08-31', 2200);
reset role;

-- B: has Bellevue Downtown, needs Redmond MSFT -> perfect swap with A
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into requests (user_id, have_label, have_lat, have_lng, have_type, have_rent, have_from, have_to,
                      want_label, want_lat, want_lng, want_from, want_to)
values ('00000000-0000-0000-0000-00000000000b', 'Bellevue – Downtown', 47.6145, -122.1927, '1br', 2100,
        '2026-06-01', '2026-08-31', 'Redmond – Microsoft campus', 47.6423, -122.1391, '2026-06-01', '2026-08-31');
reset role;

-- C: leaving Bellevue Factoria, needs nothing -> A could move in
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
values ('00000000-0000-0000-0000-00000000000c', 'Bellevue – Factoria', 47.5779, -122.1690, '2026-06-01', '2026-08-15');
reset role;

-- D: needs Redmond but in winter -> no date overlap with A
select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
insert into requests (user_id, want_label, want_lat, want_lng, want_from, want_to)
values ('00000000-0000-0000-0000-00000000000d', 'Redmond – Overlake', 47.6297, -122.1424, '2027-01-05', '2027-03-31');
reset role;

-- E: San Francisco, unrelated
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
insert into requests (user_id, have_label, have_lat, have_lng, have_from, have_to)
values ('00000000-0000-0000-0000-00000000000e', 'San Francisco – SoMa', 37.7785, -122.4056, '2026-05-15', '2026-08-31');
reset role;

-- F: same school as A (tamu.edu), leaving Bellevue Crossroads -> A could move in
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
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

-- A cannot write someone else's request.
do $$ declare n int; begin
  update requests set notes = 'hacked' where user_id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A updated B''s request'; end if;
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

select 'ALL SQL TESTS PASSED' as result;
