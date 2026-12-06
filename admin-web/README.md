# FURever Home Admin web preview

This is a standalone, dependency-free presentation preview of the Admin workspace. It uses clearly labeled sample records and has no Supabase connection, authentication, live ID documents, or persisted moderation actions. Do not use it to manage real accounts or personal documents.

## Run locally

From the repository root, serve this directory with any static file server. For example:

```powershell
python -m http.server 4173 --directory admin-web
```

Then open `http://localhost:4173`. You can also open `index.html` directly in a browser.

The overview, user search/filter/detail, verification status/search/review navigation, listing status/search/review navigation, and More Tools links are interactive. The verification review uses unavailable-document placeholders. Listing photos are bundled sample pet assets. Verification and moderation decisions, staff management, and logout remain unavailable; no action writes to Supabase.
