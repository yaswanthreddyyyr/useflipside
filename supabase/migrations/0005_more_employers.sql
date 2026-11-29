-- More company email domains: large US employers of interns and new grads.
--
-- Rules for this list:
--   * Only domains the company issues to its own employees. Never a domain where the
--     public can get an address (gmail.com, outlook.com, icloud.com, yahoo.com,
--     comcast.net, att.net, bloomberg.net, ...): anyone could sign up as "verified".
--     supabase/tests/matching_test.sql checks a blocklist of these.
--   * Matching is exact, so subdomains (name@us.ibm.com) need their own row.
--   * Every domain here had working MX records when it was added.

-- T-Mobile's domain is t-mobile.com; tmobile.com has no mail servers, so it never worked.
delete from public.allowed_domains where domain = 'tmobile.com';

insert into public.allowed_domains (domain) values
  -- Tech
  ('t-mobile.com'), ('netflix.com'), ('adobe.com'), ('intel.com'), ('amd.com'),
  ('qualcomm.com'), ('ibm.com'), ('cisco.com'), ('linkedin.com'), ('github.com'),
  ('uber.com'), ('lyft.com'), ('airbnb.com'), ('stripe.com'), ('doordash.com'),
  ('instacart.com'), ('pinterest.com'), ('snap.com'), ('dropbox.com'), ('spotify.com'),
  ('databricks.com'), ('snowflake.com'), ('palantir.com'), ('roblox.com'),
  ('atlassian.com'), ('servicenow.com'), ('workday.com'), ('intuit.com'),
  ('paypal.com'), ('ebay.com'), ('broadcom.com'), ('tesla.com'), ('spacex.com'),
  ('bytedance.com'), ('block.xyz'), ('squareup.com'), ('coinbase.com'),
  ('robinhood.com'), ('openai.com'), ('anthropic.com'), ('ti.com'), ('micron.com'),
  ('hp.com'), ('hpe.com'), ('dell.com'), ('samsung.com'), ('cloudflare.com'),
  ('datadoghq.com'), ('mongodb.com'), ('twilio.com'), ('hubspot.com'), ('figma.com'),
  -- Finance and trading
  ('capitalone.com'), ('jpmorgan.com'), ('jpmchase.com'), ('gs.com'),
  ('morganstanley.com'), ('citi.com'), ('bofa.com'), ('wellsfargo.com'),
  ('blackrock.com'), ('janestreet.com'), ('citadel.com'), ('citadelsecurities.com'),
  ('twosigma.com'), ('deshaw.com'), ('americanexpress.com'), ('aexp.com'),
  ('visa.com'), ('mastercard.com'), ('schwab.com'),
  -- Consulting
  ('mckinsey.com'), ('bcg.com'), ('bain.com'), ('deloitte.com'), ('pwc.com'),
  ('ey.com'), ('kpmg.com'), ('accenture.com'),
  -- Aerospace, auto, energy, consumer, telecom
  ('boeing.com'), ('lmco.com'), ('rtx.com'), ('ford.com'), ('gm.com'),
  ('exxonmobil.com'), ('chevron.com'), ('pg.com'), ('pepsico.com'), ('pfizer.com'),
  ('walmart.com'), ('target.com'), ('nike.com'), ('att.com'), ('verizon.com'),
  ('comcast.com')
on conflict (domain) do nothing;
