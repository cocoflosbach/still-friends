# Still Friends?

A phone-first PWA for wonderful people with questionable follow-through.

## Stack

- Standard Next.js 16 App Router with React and TypeScript
- PostgreSQL and Drizzle ORM
- Better Auth with database-backed sessions; Google sign-in for production
- CSS/Tailwind, Lucide icons, web app manifest
- Vercel-compatible Node.js route handlers

The application has no Vinext, Sites or Cloudflare runtime dependency. Node 22 LTS is the deployment target. This computer currently uses Node 23; local checks also run on that version.

## Run locally

A private `.env.local` was generated for this checkout. It contains unique local database credentials and secrets. Do not commit it. If setting up a different checkout, copy `.env.example` and fill in its values first.

```sh
npm ci
npm run db:up
npm run db:migrate
npm run dev
```

Open http://localhost:5173. The database uses 127.0.0.1:5434; it is isolated from other local databases. Docker must be running. The official `postgres:17-alpine` image and a named Docker volume preserve records across restarts. `npm run db:down` stops this project's database without deleting its volume.

The preview and themes work without signing in. Use `/sign-in` to create a local test account. Password registration/sign-in is enabled only by `next dev`; production uses Google. Different browser profiles can test different users. No simulated identity or trusted identity headers are used.

Google Calendar connection remains separate from app sign-in and requests only read access. See `GOOGLE_CALENDAR_SETUP.md`.

## Checks

```sh
npm run test
npm run typecheck
npm run build
```

With the local dev server and database running:

```sh
node tests/accounts.integration.mjs
```

The integration check creates disposable users, tests real sessions, circle membership and private-date isolation, then removes its test records.

Do not run a production build concurrently with the development server. Stop dev first, build, then restart. `npm start` serves the production build on port 5173; local-password login is disabled in this mode.

## PostgreSQL migrations

After a schema change:

```sh
npm run db:generate
npm run db:migrate
```

Commit generated SQL and Drizzle metadata. Apply migrations explicitly before deploying a release; application startup never creates tables or changes schema.

## Vercel

See `VERCEL_DEPLOYMENT.md`. No Vercel project has been created or deployed by this migration.

## Preserved prototype

The original source snapshot is in ignored `work/migration-backup/pre-nextjs-source.tar.gz`. The old Cloudflare configuration and SQLite migrations are in ignored `work/legacy-cloudflare/`. The original D1 database is retained in `.wrangler/` and copied to `work/migration-backup/original-d1.sqlite`.

At migration time, the original clubs, members, private dates and calendar connections tables all contained zero records, so no user records needed transfer. The visible sample friends are still demo data. Legacy backups and local databases are excluded from Git and Vercel uploads.

## Current product limits

Calendar import is on demand, not continuous sync. Event times are retained in source details but the UI displays dates. Message capture is a conservative on-device English date parser with mandatory review. Group occasions now have an in-app reminder worker and opt-in web-push delivery; hosting and device setup are required before delivery. Email notifications and payment collection are not enabled. Source calendar cancellations do not automatically remove saved dates.


## Friendship clubhouse

Open **The game** to try introductions, persona selection and crowning, important occasions with preparation steps, agreed pacts and invoice-style redemptions. The sample circle includes a graduation and a loving invoice. **Preview as** switches demo roles only; it never impersonates a real account.

Saved circles use authenticated membership checks. Existing circles gain the new features without changing their old missions or importing private dates into groups. Game records use the existing versioned circle data; notification subscriptions and inbox records have their own PostgreSQL migration.

`npm run test` now covers the game's consent, attendance, invoice and waiver rules plus reminder timing and quiet hours. With the dev server running, `node tests/accounts.integration.mjs` tests the full authenticated group/event/invoice flow, private-date isolation and notification access; when a local `CRON_SECRET` is configured it also checks worker deduplication and inbox isolation. Test records are removed afterward.

See `VERCEL_DEPLOYMENT.md` for reminder setup and pilot limitations. Production-build verification can use `NEXT_DIST_DIR=.next-verify npm run build` while the local dev server stays on its normal build directory.
