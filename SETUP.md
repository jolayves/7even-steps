# Going live: 7even Steps portal + CRM

Without these keys the site runs as a demo (sample data, saved in each browser). Add them and it
switches itself to live mode: real saved data, a private document vault, email sign-in links for
clients and the team, and Stripe billing. Check progress any time in **CRM → Settings & Security**.

About 30 minutes. You need a Supabase account and a Stripe account (both free to start).

---

## 1. Supabase (database, document vault, sign-in links)

1. Go to supabase.com → **New project**. Pick a strong database password, region **East US**.
2. **SQL Editor → New query**, paste all of `supabase/schema.sql`, click **Run**.
   - This creates the tables, turns on row-level security, makes the private `client-docs` bucket
     and adds `info@ttlbseven.com` as the owner. Change that email in the last lines first if Toni
     uses a different one.
3. **Authentication → URL Configuration**
   - Site URL: `https://7evensteps.vercel.app` (or your own domain)
   - Redirect URLs: add `https://7evensteps.vercel.app/**` and `https://7evensteps-crm.vercel.app/**`
4. **Authentication → Emails → SMTP Settings**: turn on custom SMTP (Resend, Postmark or Google
   Workspace). Supabase's built-in sender only allows a few emails an hour, which isn't enough for
   real clients, and Supabase won't use the branded templates until custom SMTP is on.
5. Branded sign-in emails. Their links land on `/auth/confirm`, so clients never see a raw token
   in the address bar. Either:
   - **From the command line** (templates live in `supabase/templates/` and are wired up in
     `supabase/config.toml`): `supabase link --project-ref <your project ref>`, then
     `supabase config push`. Check the diff it shows before you confirm; it pushes the whole
     `[auth]` section, including the site URL and redirect URLs.
   - **Or by hand**: **Authentication → Emails → Magic Link** template, paste
     `supabase/templates/magic_link.html`; **Confirm signup** template, paste
     `supabase/templates/confirmation.html` (a first-time client gets that one).

   Until this is done, sign-in still works: the default email's link is caught by the site and
   finished on the server.
6. **Project Settings → API**: copy the Project URL, the `anon` key and the `service_role` key.

## 2. Stripe (billing)

1. stripe.com → finish account activation (business details, bank account for payouts).
2. **Developers → API keys** → copy the **Secret key**.
3. **Developers → Webhooks → Add endpoint**
   - URL: `https://7evensteps.vercel.app/api/stripe/webhook`
   - Events: `invoice.paid`, `invoice.payment_failed`, `checkout.session.completed`
   - Copy the **Signing secret**.
4. **Settings → Billing → Customer emails**: turn on emails for finalized invoices and receipts.

> Credit repair law (CROA) bans charging before the work is done. The CRM enforces this: a month
> can only be billed after it ends, after the 3-day cancellation window, with the agreement signed
> and dispute letters already mailed. Don't create Stripe subscriptions or payment links outside the
> CRM that charge upfront.

## 3. Add the keys in Vercel

Vercel → project **toni-bates-credit** → Settings → Environment Variables → Production:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key (secret; never share it) |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `NEXT_PUBLIC_SITE_URL` | `https://7evensteps.vercel.app` |
| `ANTHROPIC_API_KEY` | optional: turns on the AI letter writer |

`CRM_EMAIL`, `CRM_PASSWORD` and `SESSION_SECRET` are already set. The password login stays as the
owner's backup way in.

Then redeploy (Deployments → ⋯ → Redeploy).

## 4. First run

1. Sign in at `/login`. **Settings & Security** should show every connection as connected.
2. The live CRM starts empty (the demo clients stay in the demo). Add your first client, or
   convert a lead.
3. On the client's page, click **✉ Portal invite**. They get a one-tap sign-in link, and can
   upload their ID and proof of address straight into the private vault.
4. Add teammates in **Settings & Security → Team**. They sign in with an emailed link; no
   passwords to share.

To try it without real money, use Stripe's test-mode keys first, then swap in live keys.
