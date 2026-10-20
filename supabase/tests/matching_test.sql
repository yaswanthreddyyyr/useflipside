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

-- Domain signals must not work for anon.
reset role;
set role anon;
do $$ begin
  perform * from domain_signals('00000000-0000-0000-0000-00000000000b');
  raise exception 'FAIL: anon called domain_signals';
exception when insufficient_privilege then null;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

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

select 'ALL SQL TESTS PASSED' as result;
