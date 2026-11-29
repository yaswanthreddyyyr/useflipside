<p align="center">
  <img src="docs/hero.png" alt="Flipside: wrong side of town? Meet your flipside." width="720" />
</p>

<h1 align="center">Flipside</h1>

<p align="center">
  <b>Free, open-source housing swaps for interns.</b><br />
  Living on the wrong side of town, or the wrong side of the country, for your internship?<br />
  Flipside finds the person with the opposite problem.
</p>

<p align="center">
  <a href="https://useflipside.com">useflipside.com</a> ·
  <a href="https://useflipside.com/demand">Live demand</a> ·
  <a href="#run-it-locally-in-5-minutes">Run locally</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

---

## Why

Every summer, thousands of interns relocate for 10–16 weeks. Many end up paying for a place they're not using, or commuting two hours a day. I built Flipside after spending a fall internship commuting from Redmond to Bellevue because I couldn't find housing near the office.

Meanwhile, the opposite person almost always exists:

- a Redmond intern who found a place in Bellevue,
- a UT Austin student interning in Boston while an MIT student interns in Austin,
- a UW student leaving an empty room in the U District all summer.

Sublet sites are city-by-city listing boards. Flipside is a **matcher**: tell it what you have, what you need and when, and it finds the people who fit.

## How it works

1. **Post your situation.** Where you live now, where you need to be, and your dates. It takes about two minutes.
2. **See ranked matches.**
   - **Swaps:** they have your target and need your place.
   - **Places for you:** someone leaving a place where you need to be.
   - **People for your place:** someone arriving where you live.
3. **Connect.** Contact details are shared **only when both people tap Connect**.

<p align="center">
  <img src="docs/listing.png" alt="Step-by-step listing flow" width="49%" />
  <img src="docs/matches.png" alt="Matches page" width="49%" />
</p>

**Trust by default:**
- Sign-in requires a `.edu` or approved company email, so every listing belongs to a verified student or employee.
- Matches show a 🎓 *Same school* or 💼 *Same company* badge without revealing the actual domain.
- Public stats hide any area with fewer than 3 listings.

## Tech

- **Next.js 15** (App Router, Server Actions) + **Tailwind CSS 4**
- **Supabase**: Postgres, magic-link auth, Row Level Security on every table
- **Matching in SQL.** `matches_core()` filters candidates by distance (haversine) and date overlap. `lib/matching.ts` then classifies each match as swap, move-in or move-out and ranks it by date coverage, distance, budget and the same-school signal.
- **Privacy in the database, not just the UI.** Emails are only reachable through `my_connections()`, which requires interest from both sides. RLS and grant behavior is covered by SQL tests.
- **Daily digest** cron (Vercel) with Resend email.

## Run it locally in 5 minutes

You need Node 20+ and Docker.

```bash
git clone https://github.com/yaswanthreddyyyr/flipside && cd flipside
npm install
npx supabase start     # local Postgres + auth, runs migrations and seeds demo users
npm run dev:local      # http://localhost:3001
```

Open http://localhost:3001/dev/login?as=marcus@gatech.edu to sign in as a demo user. This shortcut only exists in local development. Sign-in emails go to the local inbox at http://127.0.0.1:54324.

## Tests

```bash
npm test          # matching and ranking unit tests
npm run test:sql  # migrations, matching, RLS and privacy tests in a throwaway Postgres (Docker)
npm run lint
```

## Project layout

| Path | What |
| --- | --- |
| `supabase/migrations/` | Schema, RLS policies and RPCs (`find_matches`, `my_connections`, `public_demand`, …) |
| `supabase/tests/` | SQL tests for matching, privacy and permissions |
| `lib/matching.ts` | Classification and ranking |
| `lib/places.ts` | Curated intern hubs and neighborhoods, ranked first in search |
| `lib/place-index.ts` | Server-side search over hubs plus every US city, ZIP and college (`lib/data/us-places.json`, built by `npm run places:build` from Census + IPEDS) |
| `app/` | Pages, Server Actions (`app/actions.ts`) and the digest cron (`app/api/cron/digest`) |

## Self-hosting

1. Create a Supabase project and apply the migrations with the CLI: `supabase link --project-ref <ref>` then `supabase db push` (or set up `.github/workflows/migrate.yml`, which does this on every merge to `main`). Don't paste the SQL into the dashboard: `db push` records what has been applied.
2. Deploy to Vercel. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL` and `CRON_SECRET`. See `.env.local.example`.
3. In Supabase Auth, turn on **Confirm email**, set the Site URL and redirect URLs, and configure custom SMTP, because the built-in sender is heavily rate-limited.

## Roadmap

- **3-way swap cycles** (Boston → Austin → Seattle → Boston)
- Free-text address search
- Photos and video walkthrough links on listings
- More cities and campuses ([add yours](CONTRIBUTING.md#add-a-city-or-campus))

## License

[AGPL-3.0](LICENSE). You're free to use, modify and self-host Flipside. If you run a modified version as a service, you must share your changes under the same license.
