# Flipside

Housing swap and sublease matching for interns. You post where you **have** a place and where you **need** one, plus dates. Flipside finds:

- **Swaps**: you're in Redmond and need Bellevue, they're in Bellevue and need Redmond.
- **Move-in matches**: someone leaving a place in the area you need.
- **Move-out matches**: someone arriving where you are now.

Contact details are shared only after **both** people click *Interested*.

Stack: Next.js 15 (App Router) + Supabase (Postgres, magic-link auth, RLS) + Tailwind. Optional emails go through Resend.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. Under **Authentication → URL Configuration**, set Site URL to `http://localhost:3000`. Add `http://localhost:3000/auth/callback` (and later your production URL) to Redirect URLs.
4. Run `cp .env.local.example .env.local` and fill in the URL and publishable key from **Project Settings → API Keys**.
5. Run `npm install`, then `npm run dev`, and open http://localhost:3000.

Optional notifications: set `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY`. People then get an email when someone is interested in them and when a match becomes mutual. Without these keys, notifications are skipped.

Supabase's built-in email sender is rate-limited to a few emails per hour. Before launch, configure custom SMTP (Resend works) under **Authentication → SMTP**.

## Who can sign up

Signup requires a `.edu` email or a domain listed in `public.allowed_domains`. The check is enforced by a database trigger. To add a company:

```sql
insert into public.allowed_domains (domain) values ('stripe.com');
```

## Tests

```bash
npm test          # scoring/ranking unit tests (lib/matching.ts)
npm run test:sql  # migrations + matching + RLS tests in a throwaway Postgres container (needs Docker)
```

## Layout

| Path | What |
| --- | --- |
| `supabase/migrations/` | Schema, RLS policies, `find_matches()` and `my_connections()` RPCs |
| `lib/matching.ts` | Classifies candidates as swap, move-in or move-out, and ranks them |
| `lib/places.ts` | Preset locations: 90+ intern hubs and university towns. Add more here. |
| `app/actions.ts` | Server actions: sign in, save request, interest, report |
| `app/{request,matches,connections}` | Main pages |

## Roadmap

- 3-way swap cycles (A→B→C→A)
- Free-text address search with maps autocomplete in place of preset areas
- Saved alerts when a new match appears
- Moderation view for `reports`
