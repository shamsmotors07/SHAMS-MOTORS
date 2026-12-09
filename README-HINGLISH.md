# SHAMS MOTORS

OLX-style vehicle marketplace starter built with React, Vite and Supabase. Includes responsive mobile layout and installable PWA shell.

## What is included
- Existing vehicle marketplace: email registration/login, vehicle categories, search, public listings, up to 5 photos, call seller, own-listing deletion.
- Mobile-responsive UI.
- PWA manifest, app icons and service worker (install from a supported mobile browser).
- Supabase SQL setup for the `vehicles` table, Row Level Security and `vehicle-photos` storage bucket.

## One-time setup
1. Install Node.js LTS and open this project folder in VS Code.
2. Copy `.env.example` to `.env` and fill in your Supabase Project URL and publishable/anon key. Never use a `service_role` key in a browser app.
3. In Supabase Dashboard > SQL Editor, paste and run `supabase-setup.sql` once.
4. In terminal run:
   - `npm install`
   - `npm run dev`
5. For a production build run `npm run build`.

## Vercel deployment
- Import the existing GitHub repository `shamsmotors07/SHAMS-MOTORS` into the existing Vercel project.
- In Vercel Project Settings > Environment Variables add these two names with the matching values from your local `.env`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Select Production, Preview and Development.
- Redeploy after saving environment variables. Vite variables are embedded at build time.
- In Supabase Authentication > URL Configuration, add your production website URL to Site URL / Redirect URLs as appropriate.

## Install on Android
Open the deployed HTTPS website in Chrome, then browser menu > Install app (or Add to Home screen). The PWA shell can cache the app shell; listing/auth/photo operations still need internet and Supabase access.

## Important
This archive intentionally does not include `.env`, `node_modules`, or generated build output. Do not share secret keys. The Supabase publishable/anon key is intended for browser use only when database and storage RLS policies are configured correctly.
