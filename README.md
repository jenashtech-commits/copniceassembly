# NIC Assembly — Live Deployment Guide

This package turns the app into a real church system:
**Supabase** stores accounts, flyers, events & donations, and **Paystack** processes live
Mobile Money + card giving. The Paystack secret key stays on a serverless function, never in the browser.

> The app runs in **DEMO MODE** until you paste your keys, so you can preview it any time.
> A "DEMO MODE" badge shows bottom-left when keys are missing; it disappears once you go live.

```
deploy/
├─ index.html                      ← the app
├─ netlify.toml                    ← Netlify config
├─ supabase-schema.sql             ← database setup
└─ netlify/functions/
   └─ verify-payment.js            ← verifies Paystack & saves donations
```

---

## STEP 1 — Create the database (Supabase)

1. Go to **supabase.com** → create a free project (pick a region close to Ghana, e.g. EU/West).
2. Open **SQL Editor** → paste all of `supabase-schema.sql` → **Run**.
3. Open **Authentication → Providers → Email**. For instant logins, turn **"Confirm email" OFF**
   (or leave it on — the app will then tell members to confirm by email first).
4. Copy two values from **Project Settings → API**:
   - **Project URL**  → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`
   - **service_role** key → keep secret, used in Step 3 (never put this in index.html).

## STEP 2 — Create the payment account (Paystack)

1. Sign up at **paystack.com** (Ghana) and complete business verification to accept Mobile Money + cards.
2. From **Settings → API Keys & Webhooks**, copy your **Public key** (`pk_...`) and **Secret key** (`sk_...`).
   Use the `pk_test_/sk_test_` pair while testing, then switch to `pk_live_/sk_live_` when ready.

## STEP 3 — Add your keys

**In `index.html`** find the `CONFIG` block near the top of the script and fill in the public values:

```js
const CONFIG = {
  SUPABASE_URL:        "https://YOURPROJECT.supabase.co",
  SUPABASE_ANON_KEY:   "your-anon-public-key",
  PAYSTACK_PUBLIC_KEY: "pk_live_xxxxxxxx",
  VERIFY_URL:          "/.netlify/functions/verify-payment"
};
```

The three **secret** values go into Netlify (next step), NOT into index.html.

## STEP 4 — Deploy to Netlify

1. Put this `deploy/` folder in a GitHub repo (or drag the folder onto **app.netlify.com**).
2. In Netlify → **Site settings → Environment variables**, add:
   - `PAYSTACK_SECRET_KEY` = `sk_live_xxxx`
   - `SUPABASE_URL` = `https://YOURPROJECT.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase service_role secret
3. Deploy. Netlify auto-detects `netlify.toml` and publishes the function at
   `/.netlify/functions/verify-payment`.

## STEP 5 — Make the church admin

1. Open the live site → **Login → Create an account** using **copnicassembly@gmail.com**.
2. In Supabase **SQL Editor**, run (already at the bottom of the schema file):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'copnicassembly@gmail.com');
   ```
3. Log out and back in — the **Admin** tab and **Post Flyer / Add Event** buttons now appear.

---

## Test it
- Sign up a member → confirm it appears in Supabase **Table editor → profiles**.
- As admin, **post a flyer** and **add an event** → they show for everyone and save to the DB.
- Make a small gift with a **Paystack test card** (`4084 0840 8408 4081`, any future expiry, CVV `408`)
  or test Mobile Money → it appears under **Admin → Recent Giving** (written by the verify function).

## Notes
- **Custom domain:** add it under Netlify → Domain settings (free HTTPS included).
- **Deploying on Vercel instead?** Move `verify-payment.js` to `api/verify-payment.js`, change its export to
  `export default function handler(req,res){...}`, set `VERIFY_URL` to `/api/verify-payment`, and add the same
  three env vars in Vercel.
- The birthday card maker, calendar, contact and WhatsApp button need no backend — they work immediately.

---

## AI Faith Assistant (optional, paid per use)

The app has an **✨ Assistant** page (Bible Q&A, verse explanations, sermon notes, devotions).
It works once you add an AI key — the key stays server-side in the `ai-assistant` function.

1. Create an API key at **console.anthropic.com** (this is a paid service billed to your account).
2. In Netlify → **Site settings → Environment variables**, add:
   - `ANTHROPIC_API_KEY` = `sk-ant-...`
   - `AI_MODEL` = (optional) e.g. `claude-3-5-haiku-latest`
3. Redeploy the **whole folder** (so the `ai-assistant` function is included).

Until the key is added, the Assistant politely says it isn't switched on yet.
The **Verse of the Day** on the homepage needs no key — it works immediately and rotates daily.
