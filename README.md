# FURever Home

FURever Home is a mobile-first pet adoption app built with React Native and Expo. This repository contains the first navigable app foundation based on the Phase 1 analysis and screen inventory.

## App structure

- **Entry flow:** Splash → onboarding → welcome → login or sign-up → ID verification.
- **Adopter:** Home, Map, Favorites, Messages, and Profile tabs, plus pet, application, meetup, and notification screens.
- **Pet Lister:** Dashboard, My listings, Add pet, Messages, and Profile tabs, plus applications, listing, and meetup workflows.
- **Administrator:** Overview, Users, Verify, Listings, and More tabs for moderation and account tasks.
- **Manager:** Overview, Adoptions, Meetups, Listings, and More tabs for monitoring and coordination.
- **Shared design system:** reusable cards, fields, badges, chips, buttons, map/photo placeholders, and accessible mobile touch targets.

Routes live in `src/app/`; reusable UI and workflow screens live in `src/components/`. Role-specific screens share route layouts and common components.

## Current prototype limits

The screens use sample data and placeholder map/photo areas. Sign-in, Google sign-in, uploads, messaging, notifications, account moderation, and adoption records are not connected to a backend yet. Admin and Manager dashboards are previewable from Welcome for design review; real accounts should be provisioned by an Admin. Identity document images must remain private to authorized Admins when a backend is added.

## Run locally

```bash
npm install
npx expo start
```

Use the Expo CLI to open Android, iOS, or web previews.
