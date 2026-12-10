# NIC Assembly — Vercel deployment

This branch contains the standalone NIC Assembly website, retaining the existing royal-blue, gold and white visual design. It connects to the existing Supabase project and existing `flyers` Storage bucket. It does **not** create a replacement Supabase project or copy existing records.

## Deploy safely

1. Keep Vercel's production branch set to `main`.
2. Push this branch to GitHub and open its Vercel Preview Deployment.
3. Test the preview before merging this branch into `main`.
4. Do not merge until the Supabase migration below has been applied and the preview checks pass.

The Vercel project should use:
- Framework preset: Vite
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`

A `vercel.json` is included with these build settings. The `api/` directory contains Vercel Node.js functions.

## Existing Supabase project

The browser app uses the existing NIC Assembly Supabase project URL and public/anon key already configured in `index.html`. Never put a Supabase service-role key or Paystack secret in browser code.

Before using this branch, open the **existing** Supabase project → SQL Editor and run the migration file:

`supabase/migrations/003_vercel_app_compatibility.sql`

This migration is additive. It adds the missing `officers`, `media`, and `public_donations` tables and the public/admin access policies needed by this site. It also allows public visitors to read published events, sermons, flyer categories and the public flyers bucket. It does not delete or replace existing profiles, events, sermons, giving records, flyer objects or categories.

The existing migrations `001_initial_schema.sql` and `002_persist_flyer_categories.sql` are included for reference; do not rerun them if they have already been applied.

## Vercel environment variables

In Vercel → Project → Settings → Environment Variables, add these **server-side** variables for Preview and Production:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Existing Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Existing Supabase service-role key; secret, server only |
| `PAYSTACK_SECRET_KEY` | Paystack secret key for server-side transaction verification |
| `OPENAI_API_KEY` | Optional; enables the Assembly AI assistant |
| `OPENAI_MODEL` | Optional; defaults to `gpt-4o-mini` |

Do not add the service-role key or Paystack secret to any `VITE_*` variable. Do not commit them to GitHub. Redeploy the Preview after adding or changing environment variables.

The Paystack public key remains in the browser configuration. For live giving, use the matching live secret key in Vercel. Use Paystack test keys only in a separate test configuration.

## Connected features

- **Events:** existing `events` table; public visitors see published events.
- **Flyers:** existing public `flyers` Storage bucket and `flyer_categories` table. Flyer titles are preserved in uploaded filenames.
- **Gallery:** photos stored under the `gallery/` prefix in the existing `flyers` bucket; album IDs are retained in filenames.
- **Sermons:** existing `sermons` table.
- **Songs, articles and PDFs:** new `media` table; uploaded files use the existing bucket.
- **Officers:** new `officers` table; photos use the existing bucket.
- **Giving:** Paystack verification happens server-side; verified public gifts are recorded in `public_donations`.
- **AI Assistant:** Vercel API route; requires `OPENAI_API_KEY`.
- **Installable app:** web manifest and service worker included.

## Admin access

The app reads the signed-in user's role from the existing `profiles` table. An authorized administrator must already have `role = 'admin'`. Do not promote an account by email without confirming the account belongs to the Assembly administrator.

## Important verification notes

- The database migration must be applied before Preview testing of the features that use the new tables and policies.
- The payment endpoint returns a configuration error until the required server-side environment variables are present.
- The AI assistant remains switched off until `OPENAI_API_KEY` is configured.
- Keep the current production `main` branch untouched until Preview validation is complete.
