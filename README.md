# NIC Assembly — Vercel Deployment

This repository contains the NIC Assembly website and member experience. The root `index.html` is the standalone interface. Vercel serves the website and the server-side endpoints in `api/`.

## Existing services

- **Hosting:** Vercel
- **Database and authentication:** the existing Supabase project
- **File storage:** the existing public `flyers` bucket
- **Online giving:** Paystack, enabled only when server-side verification is configured
- **Faith Assistant:** Anthropic API, enabled only when its server-side key is configured

Do not create a replacement Supabase project or run a fresh schema over the existing database. The application is designed to use the existing NIC Assembly tables and records.

## Vercel project settings

Use the existing Vercel project connected to this repository:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
- Production branch: `main`

The current Supabase browser configuration uses the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` environment variables already configured in Vercel. The standalone page also contains the existing Supabase URL and public anon key; these are public client credentials and are protected by Supabase RLS.

## Optional server-side environment variables

Add these in Vercel Project Settings → Environment Variables. Keep secrets server-side; never place them in `index.html`, a `VITE_*` variable, or Git.

### Online giving

Online giving stays disabled until all four variables are present:

- `PAYSTACK_PUBLIC_KEY` — Paystack public key
- `PAYSTACK_SECRET_KEY` — Paystack secret key
- `SUPABASE_URL` — existing Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service-role secret

The browser receives only the public Paystack key from `/api/payment-config`. The endpoint `/api/verify-payment` independently verifies each transaction with Paystack, checks for a successful GHS transaction, and records it in the existing `donations` table. The unique reference index makes repeated verification requests idempotent.

Use Paystack test credentials and test transactions in Preview first. Do not enable live giving until a successful test transaction is verified and its receipt appears in the admin giving records.

### Faith Assistant

Optional variables:

- `ANTHROPIC_API_KEY` — Anthropic API key
- `AI_MODEL` — optional model override; the endpoint has a default

Without the API key, `/api/ai-assistant` returns a not-configured response and the app displays a friendly unavailable message.

## Authentication

The existing Supabase Auth trigger creates a `public.profiles` row when a new auth user is registered. Password recovery uses Supabase email recovery and returns to the current site origin. Add the Vercel Preview URL pattern to Supabase Authentication → URL Configuration before testing password recovery from a preview deployment.

## Safety and data preservation

- Keep Supabase Row Level Security enabled.
- Never expose the Supabase service-role key or Paystack secret key in browser code.
- Do not permit public database writes to make the UI work.
- Do not create fake member, event, sermon, or giving records for testing.
- Do not switch production traffic until the Vercel Preview has been checked for sign-in, events, flyers, gallery, media, admin permissions, and mobile layout.
