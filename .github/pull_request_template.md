## What and why

<!-- What does this change, and what problem does it solve? Link the issue if there is one (Fixes #123). -->

## Screenshots

<!-- For UI changes: before and after, ideally on mobile and desktop. Delete if not relevant. -->

## Checklist

- [ ] `npm test && npm run test:sql && npm run lint` pass locally
- [ ] Database changes are in a **new** migration (`supabase/migrations/NNNN_description.sql`), not an edit to an old one
- [ ] Anything that exposes user data goes through a permission-checking RPC, with an SQL test in `supabase/tests/matching_test.sql`
- [ ] Existing place `id`s and labels in `lib/places.ts` are unchanged
