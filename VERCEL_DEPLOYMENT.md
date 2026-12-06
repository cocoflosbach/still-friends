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
