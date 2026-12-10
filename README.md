# nextjs-supabase-secure-starter

A small Next.js 16 + Supabase app (shared projects with tasks) with the security basics that AI-generated apps often miss. Use it as a starting point, or as a checklist for your own app.

## What's done, and where

| Risk | What this starter does | Where |
|---|---|---|
| Users reading each other's data | RLS on every table, a shared-membership model, column-level grants, no `anon` access | `supabase/migrations/0001_projects.sql` |
| Service key in the browser | No service-role client exists. The **build fails** if a secret gets a `NEXT_PUBLIC_` name, or if a service key is pasted into a public variable | `lib/env.ts`, `next.config.ts` |
| A key slipping into the bundle anyway | After build, a scanner checks every browser file for service-role JWTs and `sb_secret_` keys | `scripts/check-bundle.mjs` |
| Trusting a forged session | Server code uses `auth.getUser()`, which verifies the token with Supabase Auth, and never trusts cookie contents alone | `lib/supabase/server.ts` |
| Leaking which records exist | A project you can't see returns 404, the same as one that doesn't exist | `app/projects/[id]/page.tsx` |
| Account discovery | Sign-in gives the same error for unknown email and wrong password | `app/login/actions.ts` |
| Bad input | Every server action validates input with zod (UUIDs, lengths) | `app/projects/actions.ts` |
| Clickjacking and similar | CSP, `frame-ancestors 'none'`, HSTS, nosniff, referrer and permissions policies | `next.config.ts` |

## Tested

| Check | Result |
|---|---|
| RLS: 14 probes, run as 3 users and an anonymous visitor (9 attacks must fail, 5 normal actions must work) | 14 / 14 pass, 0 lint findings, using [supabase-rls-test-kit](https://github.com/Kinshukmishra1661/supabase-rls-test-kit) |
| Unit tests: env guard and bundle scanner | 5 / 5 pass |
| `next build`, then the bundle scan | builds; no secret keys in 13 browser files |
| Build with `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` set | fails, as intended |
| TypeScript strict | clean |

CI (`.github/workflows/ci.yml`) runs all of the above on every push.

The sign-in and page flows have not been run end to end against a live Supabase project in this repo's CI. Run them locally with `supabase start` (below).

## Run it locally

```bash
npm install
supabase init                                         # once: creates supabase/config.toml, keeps the migrations
supabase start                                        # local Supabase (needs Docker)
supabase db reset                                     # applies migrations + seed
cp .env.example .env.local                            # paste the URL and anon key that `supabase start` prints
npm run dev
```

## RLS model

- **projects:** the owner and members can read. Only the owner can rename, delete or add members. `owner_id` defaults to the caller and can't be set to someone else.
- **tasks:** anyone in the project can read, add and tick tasks. A task is always created as yourself, and only `title`/`done` can change.
- **`user_project_ids()`:** a `SECURITY DEFINER` helper with a pinned `search_path`, not executable by `anon`. Policies wrap `auth.uid()` in `(select ...)` so it runs once per query, not per row.

## Before production

- Turn on email confirmation and set redirect URLs in Supabase Auth settings
- Rate-limit sign-in (Supabase Auth has limits; add your own for heavy traffic)
- Replace `'unsafe-inline'` in the CSP with nonces if you need a strict CSP
- Add your own probes to `supabase/rls-spec.yaml` for every new table

## License

MIT
