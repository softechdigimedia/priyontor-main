# Priyontor storefront integration

This workspace connects the existing `priyontor-demo` React/Vite storefront to Supabase Auth, Supabase data, the supplied Express API, and Razorpay Checkout.

## Important project alignment

The supplied Supabase CLI config identifies project `rmrdjoshdyuqkjtyazed`. The supplied backend `.env` points at a different Supabase project. **Do not reuse the Supabase keys from that backend `.env`**. Obtain the anon/publishable key and service-role key for `rmrdjoshdyuqkjtyazed` from Supabase Dashboard → Project Settings → API, then configure both applications to use that same project URL.

## 1. Apply database migrations

From the `supabase` directory, link the CLI to project `rmrdjoshdyuqkjtyazed` and apply migrations in order. The new migration `20261126000100_priyontor_garment_store.sql`:

- Adds customer city and wishlist slug fields to profiles.
- Adds product metadata and order-item customization fields.
- Seeds the 22 product records already present in the storefront catalogue.
- Creates a public enquiry-submission table with row-level security.

The migration seeds product catalogue and pricing, but it does not invent live inventory. Set actual stock quantities before enabling stock-based sales controls.

## 2. Frontend environment

Copy `priyontor-demo/.env.example` to `priyontor-demo/.env.local` and set:

```env
VITE_SUPABASE_URL=https://rmrdjoshdyuqkjtyazed.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PROJECT_ANON_OR_PUBLISHABLE_KEY
VITE_API_BASE_URL=http://localhost:4000
```

Install and run:

```bash
cd priyontor-demo
npm install
npm run dev
```

The frontend now uses Supabase Auth for signup, login, session restore and logout; stores wishlist IDs on the signed-in profile; submits contact enquiries to Supabase; and uses the Express API for order creation, Razorpay checkout, payment verification and order history.

## 3. Backend environment

Copy `backend/.env.example` to `backend/.env`. Set the Supabase URL and keys for project `rmrdjoshdyuqkjtyazed` (not the old values from the supplied `.env`), and set Razorpay test credentials first:

```env
NODE_ENV=development
PORT=4000
STORE_BRAND=priyontor
CORS_ORIGINS=http://localhost:3000,http://localhost:5173,https://YOUR_STOREFRONT_DOMAIN
SUPABASE_URL=https://rmrdjoshdyuqkjtyazed.supabase.co
SUPABASE_ANON_KEY=YOUR_PROJECT_ANON_OR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_PROJECT_SERVICE_ROLE_KEY
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_TEST_SECRET
RAZORPAY_WEBHOOK_SECRET=YOUR_RAZORPAY_WEBHOOK_SECRET
```

Run:

```bash
cd backend
npm install
npm run dev
```

`STORE_BRAND=priyontor` prevents the legacy R. Chowdhury & Sons invoice, email and Sequel shipment routines from running for this store. Priyontor shipping currently follows the storefront policy: India courier and Kolkata pickup are free; worldwide courier is ₹1,500 below the ₹20,000 threshold. The server computes the amount. `PRIYO5` is 5% when the automatic 10% bulk discount does not apply; purchases at or above ₹20,000 receive 10% instead.

## 4. Payment flow

The checkout form does not send card numbers, expiry, CVV or UPI PIN to Priyontor. It opens Razorpay Checkout, then sends the Razorpay response to the authenticated backend verification endpoint. Use Razorpay test keys and test payments before switching to live credentials.

## 5. Deployment

- Deploy the Express backend separately and set the production environment variables above.
- Set `CORS_ORIGINS` to the exact storefront origin(s), with no trailing slash.
- Set the frontend `VITE_API_BASE_URL` to the deployed backend origin.
- Set the frontend Supabase URL and anon/publishable key to the same `rmrdjoshdyuqkjtyazed` project.
- Configure Razorpay webhook URL as `https://YOUR_API_DOMAIN/api/webhooks/razorpay` and set its webhook secret on the backend.

## Known follow-up configuration

- The existing supplied backend's email sender and invoice template are branded for R. Chowdhury & Sons. Those legacy flows are intentionally disabled for Priyontor rather than sending the wrong brand. Configure a Priyontor sender, email templates and garment invoice before enabling order emails/invoices.
- The existing Sequel delivery integration is not enabled for Priyontor. Confirm the courier provider, account credentials, pickup address and shipping policy before enabling shipment creation.
- Product imagery and editorial product details continue to come from the existing frontend catalogue; the new Supabase rows are used as the authoritative order-price catalogue and customer data store.
- This archive cannot prove that the target Supabase project has already received these migrations or that Razorpay credentials are active. Complete the steps above and run a test signup, wishlist update, contact enquiry and test-mode order before launch.
