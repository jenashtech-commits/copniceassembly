# NIC Assembly — Vercel Deployment

This repository contains the NIC Assembly website and member experience. The root `index.html` is the standalone interface. Vercel serves the website and the server-side endpoints in `api/`.

## Existing services

- **Hosting:** Vercel
- **Database and authentication:** the existing Supabase project
- **File storage:** the existing public `flyers` bucket
- **Online giving:** Paystack, enabled only when server-side verification is configured
- **Faith Assistant:** Google Gemini API, using a free-tier model when the project remains on Google's Free tier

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

### Faith Assistant — Google Gemini free tier

Add this server-side variable in Vercel:

- `GEMINI_API_KEY` — API key created in Google AI Studio
- `GEMINI_MODEL` — optional model override; default is `gemini-3.5-flash-lite`

The endpoint uses the Gemini Developer API `generateContent` REST method. It validates the member's Supabase session before sending a request, keeps the API key on the server, limits conversation history and response length, and returns a friendly unavailable message if the free quota is exhausted or the service is temporarily unavailable.

**Cost control:** Keep the Google AI Studio project on Google's Free tier. Do not upgrade the project to a paid tier or enable billing for this API key. Free-tier quotas and model availability are controlled by Google and may change. The endpoint does not intentionally fall back to a paid model or paid provider. Google states that content submitted through its free tier may be used to improve its products; members should not submit confidential personal information.

Without `GEMINI_API_KEY`, `/api/ai-assistant` returns a not-configured response and the app displays a friendly unavailable message.

## Authentication

The existing Supabase Auth trigger creates a `public.profiles` row when a new auth user is registered. Password recovery uses Supabase email recovery and returns to the current site origin. Add the Vercel Preview URL pattern to Supabase Authentication → URL Configuration before testing password recovery from a preview deployment.

## Safety and data preservation

- Keep Supabase Row Level Security enabled.
- Never expose the Supabase service-role key, Gemini API key, or Paystack secret key in browser code.
- Do not permit public database writes to make the UI work.
- Do not create fake member, event, sermon, or giving records for testing.
- Do not switch production traffic until the Vercel Preview has been checked for sign-in, events, flyers, gallery, media, admin permissions, and mobile layout.
