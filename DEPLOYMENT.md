# Deployment and sign-in setup

## Render

The `render.yaml` Blueprint defines the existing backend and static frontend services. Sync the Blueprint after a merge so the backend receives the MindfulByte Supabase URL and publishable key. The publishable key is public by design; database access is restricted by row-level security. Keep private credentials out of the repository.

If the existing backend service does not sync Blueprint environment values automatically, set these in its Render dashboard:

- `SUPABASE_URL`: `https://esrahkpsdjzxyjakynwi.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY`: the active publishable key from the MindfulByte Supabase project
- `FRONTEND_URL`: `https://mindfulbyte-frontend.onrender.com`

The frontend needs `VITE_API_BASE_URL=https://mindfulbyte.onrender.com`, `VITE_SUPABASE_URL`, and the public `VITE_SUPABASE_PUBLISHABLE_KEY`. The production bundle has public defaults for the MindfulByte project. Frontend `VITE_` values are embedded in the browser bundle and must never contain secrets.

After deploy, check `https://mindfulbyte.onrender.com/health` and `/ready`. `/ready` returns 200 only when the Supabase Data API and `public.bytes` table are reachable. The new database includes three starter Bytes so the home and browse views have content on first launch.

## Supabase Auth

Email signups may require the user to confirm their email before signing in. In Authentication → URL Configuration, set the site URL to the frontend origin and allow the local and production signup confirmation URLs.

For Google sign-in, enable Google in Authentication → Sign In / Providers, add a Google Web OAuth client ID and its client secret, and add the callback URL shown by Supabase to the Google Cloud OAuth client's authorized redirect URIs. Add `https://mindfulbyte-frontend.onrender.com/dashboard` to Supabase's allowed redirect URLs. The app now starts Supabase OAuth directly; the sign-in button cannot complete until the provider setup is saved.

The API validates Supabase access tokens with Auth and sends each user's token to Postgres so row-level security stays in force. It does not need or use a service-role key.

## Accounts and old database

The new Supabase project starts with no user accounts. MongoDB accounts and passwords were not migrated, so users need to create new accounts. Old MongoDB credentials are no longer used by the app; rotate any legacy values that were exposed in earlier public commits and remove them from deployment settings.

## Health checks

`/health` checks the process. `/ready` verifies database API access. The repository health workflow checks both endpoints; Render free-tier spin-down and scheduled workflow delays can still affect response time.
