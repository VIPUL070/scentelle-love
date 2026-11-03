# Ember & Wick: candle storefront

All 7 phases done: config and tokens, schema, db client, pricing, Zod schemas, cart store,
storefront shell, landing page, candle-care page, shop (search, filters, sort, pagination),
product page, cart drawer and `/cart` page, seed data, checkout, Razorpay and Stripe
payments, idempotent webhooks, order status page, `/account` order list, admin area (dashboard, orders, products, categories, coupons, subscribers),
transactional emails, SEO (JSON-LD, sitemap, robots, OpenGraph image) and policy pages.

## Run it

```bash
npm install
cp .env.example .env.local     # fill in DATABASE_URL and the Clerk dev keys
npm run db:validate
npm run db:push                # creates the tables
npm run db:seed                # 8 sample candles, reviews, coupons WELCOME10 and FLAT200
npm run typecheck && npm run dev
```

The `db:*` scripts read `.env.local` (the Prisma CLI does not read it on its own).
The seed refuses to run when `NODE_ENV=production`.

## Try it

- `/shop`: search, filter by scent / wax / price, sort. Filters live in the URL.
- A product page: pick a size, add to cart, the drawer opens.
- `/cart`: change quantities, apply `WELCOME10` or `FLAT200` (needs ₹1,500 or more).

## Take a test payment (Phase 5)

1. In `.env.local` set `ORDER_ACCESS_SECRET` (`openssl rand -hex 32`) and `CRON_SECRET`, plus **one** provider:
   - Razorpay (test mode): `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Keep payment capture on *automatic*.
   - Stripe (test mode): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
2. `npm run db:push` again: this phase adds fields to `Order` and a `Counter` table.
3. Add a candle to the cart, go to `/checkout`, fill the form and pay.
   Razorpay test card `4111 1111 1111 1111`, any future expiry, any CVV. Stripe test card `4242 4242 4242 4242`.
4. Webhooks (point a tunnel such as ngrok at your dev server):
   - Razorpay → `POST /api/webhooks/razorpay`, events `payment.captured`, `order.paid`, `payment.failed`.
   - Stripe → `POST /api/webhooks/stripe`, events `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Razorpay orders are also confirmed straight from the browser, so a test payment works even without a tunnel;
   Stripe orders need the webhook to turn "paid".

Stock is reserved when the order is created and returned if it isn't paid within 35 minutes
(`/api/cron/release-stock`, plus a sweep on every checkout). `vercel.json` schedules the sweep daily,
the most the Vercel Hobby plan allows.

## Admin (Phase 6A)

1. Add your email to `ADMIN_EMAILS` in `.env.local` (comma-separated for several people).
2. Sign in at `/sign-in` with that email, then open `/admin`. You are promoted to ADMIN on first visit.
   Everyone else gets a 404 there. The role lives in the `User` table (`role` column) afterwards.
3. `/admin` dashboard, `/admin/orders` list with filters and search, an order page to ship (courier +
   tracking number), deliver, cancel or mark refunded. Refunds are issued in the Razorpay / Stripe
   dashboard first, then recorded here.

## Admin (Phase 6B)

- **Products:** add and edit with several sizes, each with its own price, compare-at price, stock and images
  (uploaded through UploadThing: set `UPLOADTHING_TOKEN`). Archive hides a product; delete only works for
  products that were never ordered.
- **Categories, coupons:** create, edit, delete (a category with products, or a coupon used on orders, can't be deleted).
- **Subscribers:** list plus a CSV download.

Run `npm install` again: this phase adds `uploadthing` and `@uploadthing/react`.

## Emails, SEO, policy pages (Phase 7)

Run `npm install` again: this phase adds `resend` and `@react-email/components`.

- **Emails:** set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain verified in Resend). Without them, emails are
  skipped silently and orders still work. Order confirmation is sent when payment is confirmed; the shipped email
  (courier and tracking) is sent when you mark an order shipped in `/admin`. Email failures never break an order.
- **SEO:** product pages carry Product + BreadcrumbList JSON-LD, the home page Organization + WebSite JSON-LD.
  `/sitemap.xml`, `/robots.txt` (blocks admin, API, cart, checkout, account) and a default OpenGraph image are generated.
  Set `NEXT_PUBLIC_SITE_URL` to your real domain.
- **Policy pages:** `/shipping-policy`, `/refund-policy`, `/privacy-policy`, `/terms`, `/contact`.
  **Edit `siteConfig.policies` in `src/lib/config.ts`** (legal name, address, dispatch and delivery windows, return window,
  refund time) so the text matches how you really operate. Payment providers review these pages. Also set
  `NEXT_PUBLIC_LEGAL_NAME` and `NEXT_PUBLIC_BUSINESS_ADDRESS`, and have the policy text reviewed before going live.
