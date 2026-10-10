# Ruang Digital

Private monorepo for the internal Owner App and public website.

| Path | Purpose |
| --- | --- |
| `apps/owner` | Next.js Owner App with authenticated Server Components and Server Actions |
| `apps/website` | Public Next.js website |
| `packages/business` | Business validation and regression tests |
| `packages/types`, `packages/config`, `packages/ui` | Shared types, configuration, and UI |
| `supabase/migrations` | Versioned database history; not an automatic deployment step |

## Setup and FT2 verification

Use Node.js 22.18 or newer (regression tests use native TypeScript stripping).
Install the exact dependencies in the committed lockfile:

```bash
npm ci
npm test
npm run test:ft2-ui --workspace=@ruang-digital/business
npm run typecheck
npm run build --workspace=@ruang-digital/owner
npm run build --workspace=@ruang-digital/website
```

Copy `apps/owner/.env.example` to `apps/owner/.env.local` and set the Supabase
project URL and public anon key for runtime access. Never put privileged keys
or database passwords in frontend code or `NEXT_PUBLIC_` variables.

```bash
npm run dev:owner
# Or run the production server after its build:
npm run start --workspace=@ruang-digital/owner
```

The Owner App requires a Next.js server runtime. `NEXT_EXPORT=true` is rejected.
Legacy Android source is retained under `app/`, but its generated WebView assets
are excluded and Android is outside the FT2 verification gate.

## Database and release gate

Supabase Ruang Digital Dev already has FT1 `20261007033000` and FT2
`20261009161500`. The FT2 SQL in this repository records the existing migration;
do not reapply it, reset the database, or run migrations as part of installation,
tests, builds, or CI.

The 155 regression tests include business and static source contracts. Browser
E2E with an active OWNER is a separate requirement: list/create/edit, issue V1,
reload/retry, clone V2, draft/issued printing, and unauthorized access.
Keep FT3 closed until the complete integration gate passes.

See `docs/Batch_3_FT2_Frontend_Integration_Gate.md` and
`docs/Batch_3_FT2_GitHub_Integration_Report.md` for evidence and remaining blockers.
