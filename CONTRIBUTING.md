# Contributing to Flipside

Thanks for helping interns find housing. Small, focused pull requests are the easiest to review and merge.

## Setup

Follow [Run it locally in 5 minutes](README.md#run-it-locally-in-5-minutes). Before opening a PR, run:

```bash
npm test && npm run test:sql && npm run lint
```

## Good first contributions

### Add an intern hub
Every US city, ZIP code and college is already searchable (see [`scripts/build-places.ts`](scripts/build-places.ts); regenerate with `npm run places:build`). Curated hubs are for neighborhoods interns actually search for, and rank first. Add one to `PLACES` in [`lib/places.ts`](lib/places.ts):

```ts
{ id: "ann-arbor", label: "Ann Arbor – University of Michigan", metro: "Chicago & Midwest", lat: 42.2780, lng: -83.7382 },
```

- `id` and `label` must be unique. **Never rename existing entries**, because saved listings reference them.
- Use coordinates near where interns actually live or work.

### Allow a company email domain
Interns with a `.edu` address can always sign up. To allow a company domain, add it to the `allowed_domains` insert in a **new** migration (don't edit old migrations).

### Other ideas
Look for issues labeled [`good first issue`](../../issues?q=label%3A%22good+first+issue%22).

## Guidelines

- **Privacy is a feature.** Anything that exposes user data must go through an RPC that checks permissions, with an SQL test in `supabase/tests/matching_test.sql`.
- **Database changes** go in a new file `supabase/migrations/NNNN_description.sql`.
- **Code style:** match the surrounding code. Keep UI copy plain and friendly.
- By contributing you agree that your contributions are licensed under [AGPL-3.0](LICENSE).

## Code of conduct

Please read our [Code of Conduct](CODE_OF_CONDUCT.md).
