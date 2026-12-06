# FURever Home Admin web

The Admin web uses the existing FURever Home Supabase project for authentication. The Overview reads RLS-permitted summary counts and recent administrative activity. Total Users is unavailable because profile reads are restricted. Other Admin modules currently display honest empty states and do not query Supabase.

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

Only Overview summary counts and recent audit activity are connected to Supabase. User Management, ID verification, listings, reports, adoption monitoring, analytics, full audit logs, staff management, and profile/security pages are not connected and show empty or unavailable states.

Run `npm.cmd test` for local auth-controller and Overview query tests. These tests use mocked Supabase responses; they do not sign in to the live project or verify current database grants.
