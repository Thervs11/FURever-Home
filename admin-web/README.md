# FURever Home Admin web

The Admin web uses the existing FURever Home Supabase project for authentication. The Overview reads RLS-permitted summary counts and recent administrative activity. User Management and lister names in the listing queue use the Admin-only `admin_list_users` RPC. ID Verification and the read-only Listing Management queue use the authenticated Supabase client and existing Admin access.

## Configure

Create `admin-web/.env.local` from `.env.example` and set:

- `VITE_SUPABASE_URL` to the existing project URL.
- `VITE_SUPABASE_ANON_KEY` to that project's Supabase publishable key (`sb_publishable_...`).

Vite exposes `VITE_` variables in the browser bundle. Use only the publishable key; never use a service-role or secret key. `.env.local` is ignored by Git. The tracked `.env.example` contains placeholders only.

The Supabase JavaScript SDK is declared for this Admin module.

## Run locally

From `admin-web/`:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local address printed by Vite. To create a production bundle, run `npm.cmd run build`.

## Authentication and access

Login calls `supabase.auth.signInWithPassword()`. The client persists and refreshes browser sessions. On initial load, refresh, and auth-state changes, the app retrieves the authenticated user and calls `public.has_role(_role: 'admin')`. The dashboard script is loaded only after both checks succeed. Failed or unavailable role verification fails closed; users without the Admin role are signed out.

These client checks gate the UI. Database access remains subject to the existing RLS policies. No service-role key is used in browser code.

## Data and tests

Overview summary counts and recent audit activity use the existing permitted queries. User Management calls `admin_list_users` with debounced name/email search, role filtering, and 50-row pagination (capped at 100). Its details view only displays fields returned by that RPC. ID verification loads pending requests, shows private document previews through 60-second signed URLs on the Admin review screen, and supports Admin-only approval or rejection with a required reason. Updates use the authenticated client, recheck the Admin role, and filter on pending status so already-reviewed requests cannot be processed twice. Listing Management provides a read-only, paginated queue across the verified listing statuses and obtains lister names through the Admin directory RPC; uploaded pet photos are not yet available. The Overview audit integration only reads recent permitted entries; this app does not write review actions to `audit_logs` because insert permission is not established here. Listing moderation, reports, adoption monitoring, analytics, full audit logs, staff management, and profile/security pages remain unconnected and show empty or unavailable states.

Run `npm.cmd test` for local auth-controller, Overview, User Management, verification, and Listing Management tests. These tests use mocked Supabase responses; they do not sign in to the live project or verify current database grants.
