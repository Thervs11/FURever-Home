# FURever-Home Supabase schema and access reference

This document is based on the supplied schema-column export (`Supabase Snippet Untitled query.csv`), foreign-key export (`retrieve.csv`), and RLS policy export (`rls policies.csv`). The exports are the evidence for the details below. The pasted implementation context is treated as background, not as a substitute for missing export rows.

## Coverage and known gaps in the exports

The database is described as having 15 public tables, and the foreign-key and policy exports refer to all 15. The column export supplied here contains columns only for 12 tables: `adoption_applications`, `adoption_records`, `audit_logs`, `conversations`, `favorites`, `meetups`, `messages`, `notifications`, `pet_images`, `pet_listings`, `profiles`, and part of `reports`. It does not include column rows for `roles`, `user_roles`, or `verification_requests`; the `reports` column rows stop before the policy-referenced review fields. Those columns are recorded as unknown below, not inferred.

The supplied exports do not identify primary-key constraints, unique constraints, check constraints, indexes, triggers, function definitions, storage buckets, or whether RLS is enabled on each table. `id` is the apparent identifier in many tables, but it is not labeled as a primary key in the column export. Foreign keys are fully listed in the next section. The separate implementation context describes `profiles.id` as linked to Supabase Auth and names `has_role(text)` / `is_admin()` helpers; their definitions and the `profiles.id` FK were not included in the CSV exports.

## Tables and columns

`NULL` means the export marks `is_nullable=YES`; `NOT NULL` means `NO`. Defaults are shown as exported. A default of `—` means the export gave `null` (no default).

### `adoption_applications`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `pet_id` | uuid | NOT NULL | — |
| `adopter_id` | uuid | NOT NULL | — |
| `lister_id` | uuid | NOT NULL | — |
| `reason_for_adoption` | text | NOT NULL | — |
| `living_environment` | text | NULL | — |
| `experience_with_pets` | text | NULL | — |
| `household_members` | text | NULL | — |
| `status` | text | NOT NULL | `'pending'::text` |
| `reviewed_at` | timestamp with time zone | NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |
| `updated_at` | timestamp with time zone | NULL | `now()` |

### `adoption_records`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `application_id` | uuid | NOT NULL | — |
| `pet_id` | uuid | NOT NULL | — |
| `adopter_id` | uuid | NOT NULL | — |
| `lister_id` | uuid | NOT NULL | — |
| `completed_at` | timestamp with time zone | NULL | `now()` |
| `notes` | text | NULL | — |

### `audit_logs`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | bigint | NOT NULL | — |
| `actor_id` | uuid | NULL | — |
| `action` | text | NOT NULL | — |
| `target_type` | text | NULL | — |
| `target_id` | uuid | NULL | — |
| `details` | jsonb | NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `conversations`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `pet_id` | uuid | NOT NULL | — |
| `adopter_id` | uuid | NOT NULL | — |
| `pet_lister_id` | uuid | NOT NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `favorites`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `adopter_id` | uuid | NOT NULL | — |
| `pet_id` | uuid | NOT NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `meetups`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `application_id` | uuid | NOT NULL | — |
| `scheduled_at` | timestamp with time zone | NOT NULL | — |
| `location` | text | NULL | — |
| `notes` | text | NULL | — |
| `status` | text | NOT NULL | `'pending'::text` |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `messages`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `conversation_id` | uuid | NOT NULL | — |
| `sender_id` | uuid | NOT NULL | — |
| `message_text` | text | NOT NULL | — |
| `is_read` | boolean | NULL | `false` |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `notifications`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `user_id` | uuid | NOT NULL | — |
| `title` | text | NOT NULL | — |
| `message` | text | NOT NULL | — |
| `notification_type` | text | NULL | — |
| `related_id` | uuid | NULL | — |
| `is_read` | boolean | NULL | `false` |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `pet_images`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `pet_id` | uuid | NOT NULL | — |
| `image_url` | text | NOT NULL | — |
| `is_primary` | boolean | NULL | `false` |
| `created_at` | timestamp with time zone | NULL | `now()` |

### `pet_listings`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `lister_id` | uuid | NOT NULL | — |
| `name` | text | NOT NULL | — |
| `species` | text | NOT NULL | — |
| `breed` | text | NULL | — |
| `age_months` | integer | NULL | — |
| `gender` | text | NULL | — |
| `description` | text | NULL | — |
| `health_status` | text | NULL | — |
| `vaccination_status` | text | NULL | — |
| `address` | text | NULL | — |
| `city` | text | NULL | — |
| `province` | text | NULL | — |
| `latitude` | double precision | NULL | — |
| `longitude` | double precision | NULL | — |
| `status` | text | NOT NULL | `'pending'::text` |
| `reviewed_by` | uuid | NULL | — |
| `reviewed_at` | timestamp with time zone | NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |
| `updated_at` | timestamp with time zone | NULL | `now()` |

### `profiles`

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | — |
| `full_name` | text | NOT NULL | — |
| `email` | text | NULL | — |
| `phone` | text | NULL | — |
| `municipality` | text | NULL | — |
| `barangay` | text | NULL | — |
| `house` | text | NULL | — |
| `street` | text | NULL | — |
| `subdivision` | text | NULL | — |
| `zipcode` | text | NULL | — |
| `avatar_url` | text | NULL | — |
| `created_at` | timestamp with time zone | NULL | `now()` |
| `updated_at` | timestamp with time zone | NULL | `now()` |

### `reports` (column export is incomplete)

| Column | Type | Nullability | Default |
|---|---|---|---|
| `id` | uuid | NOT NULL | `gen_random_uuid()` |
| `reporter_id` | uuid | NOT NULL | — |
| `reported_user_id` | uuid | NULL | — |
| `pet_id` | uuid | NULL | — |
| `reason` | text | NOT NULL | — |
| `description` | text | NULL | — |

The policy export also references `status`, `reviewed_by`, and `reviewed_at` on `reports`, and the FK export lists `reviewed_by -> profiles.id`. Their types, nullability, and defaults were not present in the column export.

### Tables with missing column export rows

The columns of `roles`, `user_roles`, and `verification_requests` are unknown from the supplied column CSV. The policy and FK exports establish some references and behavior, recorded below, but do not reveal their full column definitions.

## Primary keys and foreign keys

### Primary keys

The source CSV is a column listing, not a constraint listing. It does not explicitly identify primary keys. Tables commonly contain an `id` column, but this document does not assert that it is the PK without a constraint export. No PK column is shown for the missing table definitions. Request a `pg_constraint`/table-constraints export to confirm.

### Foreign keys

All rows below are from `retrieve.csv`. Delete and update rules are preserved as exported.

| Table.column | References | On delete | On update |
|---|---|---|---|
| `adoption_applications.pet_id` | `pet_listings.id` | RESTRICT | NO ACTION |
| `adoption_applications.lister_id` | `profiles.id` | RESTRICT | NO ACTION |
| `adoption_applications.adopter_id` | `profiles.id` | RESTRICT | NO ACTION |
| `adoption_records.application_id` | `adoption_applications.id` | RESTRICT | NO ACTION |
| `adoption_records.lister_id` | `profiles.id` | RESTRICT | NO ACTION |
| `adoption_records.adopter_id` | `profiles.id` | RESTRICT | NO ACTION |
| `adoption_records.pet_id` | `pet_listings.id` | RESTRICT | NO ACTION |
| `audit_logs.actor_id` | `profiles.id` | SET NULL | NO ACTION |
| `conversations.pet_lister_id` | `profiles.id` | CASCADE | NO ACTION |
| `conversations.pet_id` | `pet_listings.id` | CASCADE | NO ACTION |
| `conversations.adopter_id` | `profiles.id` | CASCADE | NO ACTION |
| `favorites.pet_id` | `pet_listings.id` | CASCADE | NO ACTION |
| `favorites.adopter_id` | `profiles.id` | CASCADE | NO ACTION |
| `meetups.application_id` | `adoption_applications.id` | CASCADE | NO ACTION |
| `messages.conversation_id` | `conversations.id` | CASCADE | NO ACTION |
| `messages.sender_id` | `profiles.id` | CASCADE | NO ACTION |
| `notifications.user_id` | `profiles.id` | CASCADE | NO ACTION |
| `pet_images.pet_id` | `pet_listings.id` | CASCADE | NO ACTION |
| `pet_listings.reviewed_by` | `profiles.id` | SET NULL | NO ACTION |
| `pet_listings.lister_id` | `profiles.id` | RESTRICT | NO ACTION |
| `reports.pet_id` | `pet_listings.id` | SET NULL | NO ACTION |
| `reports.reported_user_id` | `profiles.id` | SET NULL | NO ACTION |
| `reports.reporter_id` | `profiles.id` | RESTRICT | NO ACTION |
| `reports.reviewed_by` | `profiles.id` | SET NULL | NO ACTION |
| `user_roles.user_id` | `profiles.id` | CASCADE | NO ACTION |
| `user_roles.role_id` | `roles.id` | CASCADE | NO ACTION |
| `verification_requests.reviewed_by` | `profiles.id` | SET NULL | NO ACTION |
| `verification_requests.user_id` | `profiles.id` | CASCADE | NO ACTION |

## RLS policies as exported

The policy CSV is treated as the policy source. Every listed policy targets `{authenticated}` except the two explicitly listed `{anon}` read policies for approved pet listings/images. Policy presence does not prove RLS is enabled; verify table flags separately. `USING` governs visible/target rows, and `WITH CHECK` constrains inserted or resulting rows where supplied.

| Table | Exported access summary |
|---|---|
| `adoption_applications` | Adopters insert their own pending applications when the pet listing is approved; adopters read their own. Listers read and update applications for their listings. Managers/admins read all and can update. The insert predicate contains `p.lister_id = p.lister_id`, a tautology; it does not verify the submitted `lister_id` against the listing owner. |
| `adoption_records` | Participants, managers, and admins read. Manager/admin insert is permitted only when a matching application is approved. Managers/admins update; admins delete. |
| `audit_logs` | Admins read and delete. Insert policy is named “System can insert audit logs” but its check is `is_admin()`; this is not a trigger-only/system-only insert rule. No update policy appears in this export. |
| `conversations` | Adopter can create own conversation for an approved listing and cannot self-message as lister. Participants read/update; managers/admins read; admins delete. |
| `favorites` | Adopters can select their own favorites and insert, update, or delete their own rows. |
| `meetups` | Participants can view and update meetups associated with their applications; managers/admins can view; managers/admins update; admins delete. Participants can insert pending meetups only for approved applications. |
| `messages` | Participants can read messages and insert as themselves into their conversations. A participant who is not the sender can mark an unread message read. Admins delete. The insert policy name is malformed/truncated in the export, but its `WITH CHECK` predicate is available. |
| `notifications` | Users read/update their own rows; managers/admins insert; admins delete. |
| `pet_images` | Anonymous users read images for approved listings. Authenticated users read approved listings’ images, their own listings’ images, or images visible to managers/admins. Listers insert/update/delete images for their own pending listings; managers/admins delete. |
| `pet_listings` | Anonymous users read approved listings. Authenticated users read approved listings, their own, or all as manager/admin. Listers insert pending own listings without review metadata, update/delete their own pending listings. Managers/admins review/update; admins delete. |
| `profiles` | Authenticated users select, insert, and update only their own profile. No policy to read another user’s profile is exported, which may limit participant names and manager/admin user screens. |
| `reports` | Adopters/listers insert own reports with pending status and null review metadata. Reporters read their own; managers/admins read all and update; admins delete. The policy references fields absent from the supplied `reports` column rows. |
| `roles` | Authenticated users can read all role rows. Admins can insert, update, and delete. |
| `user_roles` | Users read their own assignments; admins read all, assign, update, and remove assignments. |
| `verification_requests` | Users read their own requests; managers/admins read all and review/update. Adopters/listers insert their own pending requests with null review metadata. The table’s columns are absent from the supplied column export. |

## Feature and screen mapping proposal

This is a proposed mapping for approval before any integration work. It uses the existing Expo Router route names and the app’s current role screens/contexts. Existing screen state appears to be local sample state; repository search found no Supabase data queries or Supabase Auth calls outside the client setup.

| Role / current route or screen | Proposed tables | Intended use |
|---|---|---|
| Shared signup/login: `src/app/signup.js`, `login.js`, `forgot-password.js`, `verify-email.js`, `complete-profile.js` | Supabase Auth; `profiles`; `roles`; `user_roles` | Authentication, create/read profile, resolve assigned role after sign-in. Table schemas for `roles`/`user_roles` still need complete column export. |
| Adopter browse/map: `src/app/adopter/(tabs)/index.js`, `map.js` | `pet_listings`, `pet_images` | Read approved listings and their images, respecting public/authenticated policies. |
| Adopter favorites: `favorites.js` | `favorites`, `pet_listings`, `pet_images` | Read own saved pet IDs, add/remove favorites, hydrate listing cards. |
| Adopter profile: `profile.js` | `profiles`, `user_roles` | Read/update own profile and display own role. |
| Adopter messages: `messages.js` | `conversations`, `messages`, `profiles` | List participant conversations, read/send messages, mark incoming messages read. Profile lookup may be blocked by current own-profile-only SELECT policy. |
| Adopter application and meetup flows (currently role screen/modal flows) | `adoption_applications`, `meetups`, `pet_listings`, `profiles` | Submit application for approved listing, view own status, coordinate meetup for approved application. Need identify the exact component actions within role screens before implementation. |
| Pet lister home/listings/add-pet: `src/app/pet-lister/(tabs)/index.js`, `listings.js`, `add-pet.js` | `pet_listings`, `pet_images` | List own pets; create/edit/delete own pending listings; attach listing images. |
| Pet lister applications/messages/profile: `messages.js`, `profile.js` plus role screens | `adoption_applications`, `conversations`, `messages`, `profiles`, `user_roles` | Review applications for own listings, converse with adopters, update own profile. |
| Pet lister verification: `src/app/verification.js`, `verification-status.js` | `verification_requests` | Submit and view own identity verification request. Actual columns and any private storage design are not in the exports. |
| Manager dashboard/adoptions/meetups/listings: `src/app/manager/(tabs)/index.js`, `adoptions.js`, `meetups.js`, `listings.js` | `adoption_applications`, `adoption_records`, `meetups`, `pet_listings`, `pet_images`, `profiles` | Review/oversee adoption workflow, listing moderation, meeting oversight. Profile joins may be blocked by profile RLS. |
| Manager reports/user verification: manager screen routes under `src/app/manager/` | `reports`, `verification_requests`, `profiles` | Review reports and verification requests, subject to incomplete `reports`/verification schema exports. |
| Admin verification/listings/users: `src/app/administrator/(tabs)/verify.js`, `listings.js`, `users.js` | `verification_requests`, `pet_listings`, `pet_images`, `profiles`, `roles`, `user_roles` | Moderate listings and identity requests; view users/role assignments. The current profile RLS allows only self-read, which appears insufficient for a cross-user admin directory. |
| Admin reports/adoptions/audit: `src/app/administrator/(tabs)/index.js`, `more.js`, and administrator dynamic screens | `reports`, `adoption_applications`, `adoption_records`, `meetups`, `audit_logs`, `notifications` | Admin overview, reports, adoption oversight, audit history and authorized notifications. `audit_logs` exported insert policy is admin-gated, not system-only. |

## Integration blockers and requirements to resolve

1. **Export the missing schema facts:** column definitions and constraints for `roles`, `user_roles`, `verification_requests`; remaining `reports` columns; primary keys/unique/check constraints; confirm `profiles.id` relationship to `auth.users`; confirm RLS enabled state.
2. **Resolve the report policy/schema mismatch:** report insert/update policies refer to `status`, `reviewed_by`, and `reviewed_at`, but these columns are absent from the supplied `reports` column CSV. Confirm whether the export was truncated or the policy export is stale.
3. **Review application insert predicate:** `p.lister_id = p.lister_id` does not bind the listing owner to `adoption_applications.lister_id`. Confirm intended constraint and policy before wiring application creation.
4. **Profile visibility:** current SELECT rule exposes only the signed-in user’s own `profiles` row. Participant labels and manager/admin directory screens need an approved way to read necessary public profile fields without exposing private fields. No schema/policy change is proposed here.
5. **Audit generation:** the exported audit insert check allows admins to insert directly. If logs are intended to be trusted and immutable, confirm the desired server-side/trigger mechanism; no update policy is shown, but admin delete is allowed.
6. **Verification documents:** the CSVs show a `verification_requests` relation but do not show storage object paths/bucket/policies or the request columns. Confirm how documents are stored and protected before implementing upload or review UI.
7. **RLS is row-level:** the exports show row predicates but do not establish column-level restrictions. Review which updates are allowed to change status, ownership IDs, review metadata, and other privileged fields before connecting write actions.

## Proposed implementation sequence (pending approval)

1. Complete/confirm schema and RLS exports, especially the gaps and inconsistencies above.
2. Audit existing auth, state providers, and screen actions against the confirmed schema; preserve current routes and presentation.
3. Integrate sign-in/session/profile/role resolution.
4. Connect approved public listing reads and pet images, then lister listing CRUD.
5. Connect favorites and adopter applications with verified policy-compatible payloads.
6. Connect conversations/messages and meetups, then manager/admin moderation, reports, verification, and audit workflows.
7. For each approved batch, verify behavior and query permissions with the project’s actual role accounts and RLS policies.

No database, policy, or frontend implementation changes are proposed by this document. The screen-to-table mapping above is awaiting your approval.
