-- Local demo data: a handful of Seattle-area interns so /matches has something to show.
-- Sign in yourself with any .edu email and post e.g. "have Redmond, need Bellevue" to see them match.
insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'priya@uw.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'marcus@gatech.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'sofia@umich.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'jordan@utexas.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'wei@cmu.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000006', 'authenticated', 'authenticated', 'sam@gatech.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000007', 'authenticated', 'authenticated', 'maya@mit.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000008', 'authenticated', 'authenticated', 'diego@utexas.edu', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000009', 'authenticated', 'authenticated', 'nina@northeastern.edu', now(), now());

-- GoTrue can't sign in users whose token columns are NULL (needed for /dev/login).
update auth.users set
  confirmation_token = '', recovery_token = '', email_change_token_new = '', email_change = '',
  email_change_token_current = '', reauthentication_token = '', phone_change = '', phone_change_token = '',
  email_confirmed_at = now()
where id::text like '11111111-%';

update public.profiles set display_name = v.name, org = v.org
from (values
  ('11111111-0000-0000-0000-000000000001'::uuid, 'Priya', 'Amazon intern · UW'),
  ('11111111-0000-0000-0000-000000000002'::uuid, 'Marcus', 'Microsoft intern · Georgia Tech'),
  ('11111111-0000-0000-0000-000000000003'::uuid, 'Sofia', 'Expedia intern · Michigan'),
  ('11111111-0000-0000-0000-000000000004'::uuid, 'Jordan', 'T-Mobile intern · UT Austin'),
  ('11111111-0000-0000-0000-000000000005'::uuid, 'Wei', 'Microsoft intern · CMU'),
  ('11111111-0000-0000-0000-000000000006'::uuid, 'Sam', 'Google intern · Georgia Tech'),
  ('11111111-0000-0000-0000-000000000007'::uuid, 'Maya', 'Tesla intern · MIT'),
  ('11111111-0000-0000-0000-000000000008'::uuid, 'Diego', 'HubSpot intern · UT Austin'),
  ('11111111-0000-0000-0000-000000000009'::uuid, 'Nina', 'Oracle intern · Northeastern')
) as v(id, name, org)
where profiles.id = v.id;

insert into public.requests (user_id, have_label, have_lat, have_lng, have_type, have_rent, have_from, have_to,
                             want_label, want_lat, want_lng, want_radius_km, want_from, want_to, max_budget, notes) values
  -- Has Bellevue, needs Redmond: perfect swap for someone stuck in Redmond working in Bellevue
  ('11111111-0000-0000-0000-000000000002', 'Bellevue – Downtown', 47.6145, -122.1927, 'studio', 2300, '2026-05-18', '2026-08-28',
   'Redmond – Microsoft campus', 47.6423, -122.1391, 8, '2026-05-18', '2026-08-28', 2400,
   'Furnished studio 5 min walk from Bellevue Transit Center. Signed a lease before my team got moved to Redmond.'),
  -- Leaving Bellevue mid-summer, needs nothing
  ('11111111-0000-0000-0000-000000000003', 'Bellevue – Crossroads', 47.6185, -122.1297, 'room', 1250, '2026-06-01', '2026-08-31',
   null, null, null, 8, null, null, null,
   'Private room in a 3BR, roommates are grad students. Utilities included.'),
  -- Has Redmond, needs Seattle SLU
  ('11111111-0000-0000-0000-000000000001', 'Redmond – Downtown', 47.6740, -122.1215, '1br', 2100, '2026-06-08', '2026-09-04',
   'Seattle – South Lake Union', 47.6256, -122.3344, 5, '2026-06-08', '2026-09-04', 2600, null),
  -- Needs Kirkland/Redmond area
  ('11111111-0000-0000-0000-000000000005', null, null, null, null, null, null, null,
   'Redmond – Overlake', 47.6297, -122.1424, 8, '2026-05-26', '2026-08-14', 2000,
   'Coming from Pittsburgh, just need a room near Overlake.'),
  -- Has Kirkland, needs Bellevue
  ('11111111-0000-0000-0000-000000000004', 'Kirkland', 47.6769, -122.2060, 'room', 1400, '2026-06-01', '2026-08-21',
   'Bellevue – Factoria', 47.5779, -122.1690, 5, '2026-06-01', '2026-08-21', 1600, null),
  -- Same school as Marcus (gatech.edu), leaving a room near the Microsoft campus
  ('11111111-0000-0000-0000-000000000006', 'Redmond – Overlake', 47.6297, -122.1424, 'room', 1350, '2026-05-20', '2026-08-31',
   null, null, null, 8, null, null, null,
   'Heading to Google in Kirkland but my lease here runs through August. Bike storage + gym in building.'),
  -- Cross-country swap: MIT student interning in Austin <-> UT student interning in Boston
  ('11111111-0000-0000-0000-000000000007', 'Cambridge – Kendall / MIT', 42.3629, -71.0901, '1br', 2600, '2026-05-25', '2026-08-20',
   'Austin – Downtown', 30.2672, -97.7431, 15, '2026-05-25', '2026-08-20', 2000,
   'My apartment is empty all summer while I''m in Austin. Two blocks from the Kendall T stop.'),
  ('11111111-0000-0000-0000-000000000008', 'Austin – UT / West Campus', 30.2849, -97.7341, 'room', 950, '2026-05-20', '2026-08-25',
   'Boston – Seaport', 42.3519, -71.0446, 8, '2026-05-25', '2026-08-20', 1800,
   'West Campus room, pool in the complex, 10 min to downtown on the bus.'),
  -- Leaving Boston for the summer, needs nothing
  ('11111111-0000-0000-0000-000000000009', 'Boston – Fenway / Northeastern', 42.3398, -71.0892, 'room', 1400, '2026-06-01', '2026-08-31',
   null, null, null, 8, null, null, null, 'Co-op in Redwood City this summer, my Fenway room is free.');
