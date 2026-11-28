# tabvar

Climbing route, topo, and issue-reporting app for [tabvar.org](https://app.tabvar.org).

Built with React Router v8 (SSR, Vite) on Cloudflare Workers, with Cloudflare D1 (via Kysely)
for data, R2 for uploads, and Mantine for UI. See [AGENTS.md](AGENTS.md) for architecture,
conventions, and the full command reference.

## Prerequisites

- Node.js `24.15.0` (see `.nvmrc`; `>=22.22.0` is supported) and npm `11.12.1`.
- A Cloudflare account with access to the tabvar resources. Local dev binds the `-dev` R2
  buckets remotely, so log in once with:

  ```sh
  npx wrangler login
  ```

## Setup

1. Install dependencies from the lockfile (`.npmrc` sets `legacy-peer-deps=true`):

   ```sh
   npm ci
   ```

2. Create `.dev.vars` in the repo root with the local secrets. Non-secret variables are
   already set in the `env.dev` block of `wrangler.json`. `.dev.vars` is gitignored; ask a
   maintainer for values.

   ```ini
   COOKIE_SECRET=...
   GOOGLE_CLIENT_SECRET=...
   MAPBOX_ACCESS_TOKEN=...
   GEMINI_API_KEY=...        # optional: without it, issue auto-moderation is skipped
   SLOPER_ID=...             # optional: Sloper data import
   SLOPER_P=...
   ```

3. Create the local D1 database and apply migrations:

   ```sh
   npm run db:migrate:local
   ```

   Wrangler stores it under `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/`.

4. Create `.env` (gitignored) pointing `DATABASE_URL` at the local SQLite file from step 3.
   `kysely-codegen` uses it to generate `app/lib/db.d.ts`:

   ```ini
   DATABASE_URL=.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<hash>.sqlite
   ```

## Development

Start the dev server at <http://localhost:5173>:

```sh
npm run dev
```

`vite.config.mts` sets `CLOUDFLARE_ENV=dev`, so the app runs in `workerd` with the `env.dev`
bindings from `wrangler.json`: local D1, plus the remote `tabvar-*-dev` R2 buckets.

### Checks

```sh
npm run verify       # typecheck + unit tests (run before finishing a change)
npm test             # Vitest only
npm run lint         # ESLint
npm run build        # local production build
```

E2E tests use Playwright against the dev server. Run `npx playwright install chromium` once,
then `npm run test:e2e`. See [docs/e2e-testing.md](docs/e2e-testing.md).

### Database changes

Add a migration with `npx wrangler d1 migrations create DB <name>`, apply it with
`npm run db:migrate:local`, then regenerate types:

```sh
npm run typegen
```

`typegen` runs `wrangler types` (Worker bindings, `worker-configuration.d.ts`) and
`kysely-codegen` (`app/lib/db.d.ts`). Rerun it after changing `wrangler.json` or the schema.
See [.agents/skills/d1-migration/SKILL.md](.agents/skills/d1-migration/SKILL.md).

## Deployment

The top level of `wrangler.json` is the production Worker (`tabvar`). Don't add remote or
`-dev` bindings there.

Deploy the Worker manually with:

```sh
npm run deploy:worker
```

The Cloudflare Pages deploy (`.github/workflows/deploy.yml`) is still in place while the
project moves from Pages to Workers. It runs `npm run build:cloudflare`, which builds and,
only when `RUN_PRODUCTION_MIGRATIONS=true`, applies D1 migrations to production with
`scripts/apply-production-d1-migrations.mjs`. That needs `CLOUDFLARE_ACCOUNT_ID` and
`CLOUDFLARE_API_TOKEN`. In CI, migrations run only when the workflow is dispatched manually
with `run_migrations: true`. If they fail, the build exits non-zero and the previous deployment
keeps serving.

Never run remote production migrations (`npm run db:migrate:production`) without explicit
approval.
