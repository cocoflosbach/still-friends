# Google sign-in and Calendar setup

The app now runs on standard Next.js and PostgreSQL. Secrets are read from `.env.local` locally and from Vercel environment variables in production. Cloudflare `.dev.vars` and Sites authentication are no longer used.

1. Create a Google Cloud project and enable Google Calendar API.
2. Configure Google Auth Platform branding/audience. Add your test users while the app is in testing. Calendar connection requests only `calendar.calendarlist.readonly` and `calendar.events.readonly`. Google account sign-in is a separate flow with basic identity permissions.
3. Create an OAuth client of type **Web application**, and register both exact local redirect URIs:
   - `http://localhost:5173/api/auth/callback/google`
   - `http://localhost:5173/api/google?action=callback`
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local`. The checkout already has local authentication/encryption secrets. Keep `GOOGLE_REDIRECT_URI=http://localhost:5173/api/google?action=callback` and `BETTER_AUTH_URL=http://localhost:5173`. Never commit secrets or paste them into chat.
5. Restart `npm run dev`. Use localhost:5173 consistently. Sign in with Google, then choose **Connect a calendar** for the separate read-only permission flow.
6. Choose a calendar and preview the next twelve months. Confirm each date before saving it. Re-importing an event updates its saved copy. No original Google events are changed.

## Data handling

Calendar access/refresh tokens are AES-GCM encrypted with a fresh IV, stored server-side per authenticated user, and never sent to the browser. State is encrypted, user-bound and expires in ten minutes, with an HttpOnly SameSite cookie (Secure on HTTPS). Google sign-in account tokens are encrypted by Better Auth. Keep production secrets stable and private.

Private dates have user-owned rows separate from circle records. Pasted message text is parsed locally; only reviewed event details are saved. No AI provider receives pasted text. English-only parsing is conservative; older messages, multiple dates, numeric regional formats and event times need manual review.

Calendar source start/end/time zone is retained, while the UI shows dates only. Imports are on demand, not continuous sync. Cancellations do not automatically remove saved dates. Recurring instances are expanded over twelve months. Previews are limited to ten pages and show a truncation notice when needed.

Disconnect revokes access and deletes the local connection. Users can optionally delete their confirmed Google dates during disconnect, or delete dates individually. Without that option, confirmed dates remain private. No automatic reminders, group sharing or payments occur.

For Vercel settings and production callback URLs, see `VERCEL_DEPLOYMENT.md`. Real Google consent/denial/revocation still needs testing once credentials are configured. Testing-mode grants may expire and require reconnection.
