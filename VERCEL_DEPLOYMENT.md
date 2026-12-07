# Deploy Still Friends? on Vercel

This project now uses Vercel's standard Next.js support. No Sites registration, Cloudflare account, custom adapter or Worker build is needed.

## 1. Database

Provision a managed PostgreSQL database (for example through your existing provider or Vercel Marketplace). Use its recommended serverless/pooled connection URL as `DATABASE_URL`. Keep provider-required TLS settings in that URL; do not disable certificate verification. Local Docker credentials are only for local development and must not be reused for production.

## 2. Project

Push the application folder to your own Git repository, then import that repository in Vercel. Select `still-friends` as the Root Directory if it is nested inside a larger repository.

Use the **Next.js** framework preset, Node **22.x**, install command `npm ci`, and build command `npm run build`. Leave output directory at the framework default. Do not configure `dist`, Workers, Vinext or a custom static export.

## 3. Environment

Set the following server-side environment variables in Vercel for the intended deployment environment:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Managed PostgreSQL connection URL |
| `BETTER_AUTH_URL` | Exact stable HTTPS app origin |
| `BETTER_AUTH_SECRET` | New high-entropy production secret, at least 32 characters |
| `GOOGLE_CLIENT_ID` | Google Web OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google Web OAuth client secret |
| `GOOGLE_REDIRECT_URI` | `https://YOUR-DOMAIN/api/google?action=callback` |
| `CALENDAR_ENCRYPTION_KEY` | Stable 64-character hexadecimal production key |

None of these should have a `NEXT_PUBLIC_` prefix. Generate separate secrets for production. Do not upload `.env.local`. Do not paste secrets into issue descriptions or chat.

## 4. Google

Enable Google Calendar API in your Google Cloud project. Configure the consent screen and test-user list/verification as applicable. Add both exact callback URLs to your Web OAuth client:

- `https://YOUR-DOMAIN/api/auth/callback/google` for account sign-in
- `https://YOUR-DOMAIN/api/google?action=callback` for separate read-only calendar consent

App sign-in does not grant calendar access. Google calendar access is optional and requested when a user connects it. Use a stable preview domain or a separate staging OAuth client for previews; arbitrary Vercel preview origins will not automatically be valid callback URLs.

## 5. Schema and release

Apply the committed migrations to the intended production database using `npm run db:migrate` with that database's URL in the environment. Use a controlled release job or a private shell; do not put the connection URL in command arguments or logs. Migrations are explicit and are not run by the Vercel build, so parallel preview builds cannot accidentally migrate production.

Deploy in Vercel. Verify Google sign-in, sign-out, circle invitations, private-date isolation, calendar consent, disconnect and event import using real test accounts before inviting friends. Never use the local password accounts as a production authentication shortcut.

The application can build without Google credentials, but live sign-in/calendar integration is not complete until the provider configuration and callbacks have been tested. Automatic reminders and continuous sync are separate future work.

## Friendship game and automatic reminders

The new **The game** tab contains group introductions, accepted nominations, shared occasions with preparation checklists, unanimous pacts and redemption invoices. A pact is copied into a future occasion only after every current member agrees. Only the assigned person can confirm their own miss; only the organiser can issue an invoice after the agreed grace period. Waivers and redemption sign-off are recorded in the circle. Contribution amounts are pledges, never charges.

Apply the new PostgreSQL migration before deploying: `npm run db:migrate`.

For web push, run `npm run reminders:setup` locally. It generates only missing keys in ignored `.env.local` without printing them. Set `VAPID_SUBJECT` to your real contact `mailto:` address or your public HTTPS site. Copy `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` into Vercel's server-side environment settings; keep the key pair stable. Redeploy after setting them. Device subscriptions are per-user and per-device, and users explicitly opt in through The game → Welcome. On iPhone, use the Home Screen installation.

`vercel.json` schedules `/api/cron/reminders` daily at 09:00 UTC by default, compatible with Hobby scheduling. This is a daily pilot schedule: Vercel does not guarantee precise delivery and a daily job cannot retry later in the same day. For reliable quiet-hour deferral and prompt retries, use an hourly or 15-minute schedule on a plan supporting it, or an authenticated external scheduler. Do not assume the presence of `CRON_SECRET` proves that the hosted job is active; verify its logs after deployment.

The endpoint rejects unauthorised requests, plans role-specific nudges at seven days, two days and on the event day, asks the busy friend to confirm attendance the following day, and nudges on an invoice's due date. It does not invent attendance or issue invoices automatically. Inbox items are deduplicated per event/user/stage. Paused, completed or cancelled reminders are suppressed; quiet hours defer device delivery. Expired subscriptions are removed and failed deliveries have up to three attempts. Browser push is best-effort and may be delivered more than once on retry; a stable notification tag coalesces duplicate display.

Pilot limits: the worker supports up to 200 circles per invocation, bounded pending-message batches, and a 60-second hosting duration. It is not a production-scale queue. Review worker logs and increase capacity before a wider launch. Private imported dates are not included in automatic group reminders. Occasions currently represent one date, rather than annual recurring records; enter the next occurrence explicitly. Email notifications, live calendar sync and payment collection remain outside this release.

Local development: restart the server after environment changes, then run `npm run reminders:dev` in another terminal to invoke the worker every fifteen minutes while your machine is on. This development runner refuses non-local origins. No live browser push has been verified until a real device subscribes with valid VAPID settings.
