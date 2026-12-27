# Tests

## Run them

```powershell
npm install            # installs vitest (already in package.json devDependencies)
npm test               # everything; the database tests skip themselves unless TEST_DATABASE_URL is set
npm run test:unit      # only the fast tests (no database, no internet; about a second)
npm run test:coverage  # unit tests + a coverage table (open coverage/index.html for the full report)
npm run test:watch     # re-runs on every file save
```

## Database tests (optional, they need their own database)

These run the real order and stock code against a real Postgres. They DELETE ALL ROWS in the
database they connect to, so use a separate, empty database, never your real one.

1. Create a second free Neon project (or a local Postgres) and call the database something with `test` in it.
2. Create the tables in it:
   ```powershell
   $env:DATABASE_URL="postgresql://...test-db..."; $env:DIRECT_URL=$env:DATABASE_URL; npx prisma db push
   ```
3. Run:
   ```powershell
   $env:TEST_DATABASE_URL="postgresql://...test-db..."; npm run test:integration
   ```

The helper refuses to start if the URL equals your `DATABASE_URL`/`DIRECT_URL` or doesn't contain "test".

## What is covered (unit, `tests/unit`)

| File | What it protects |
|---|---|
| pricing | subtotal, coupon discount (percent / fixed / cap), free-shipping threshold, GST-style rounding, never negative totals |
| coupons | active/expired/used-up/minimum-order rules and the message shown for each |
| catalog | filter + sort + page parsing from the URL, junk query strings, round-tripping to a URL |
| products | price ranges, stock status, low-stock, sale badge, family labels |
| scent | the 4 families, slugs, labels, and that the TypeScript list matches the Prisma enum |
| payment-signatures | Razorpay checkout/webhook HMAC, Stripe header + replay window, private order links, odd-length / garbage signatures |
| validations | checkout form, Indian phone/PIN, email, address, newsletter, review forms |
| product-validation | admin product form: SKU rules, duplicate variants, prices, images, slugs |
| order-transitions | which admin buttons are allowed for every order/payment status combination |
| csv | export escaping, including spreadsheet-formula injection (`=`, `+`, `-`, `@`) |
| admin-forms | admin form <-> database conversions (rupees <-> paise, note lists) |
| roles / seo / utils / action-result | admin emails, canonical URLs and JSON-LD, money/date formatting, server-action results |
| cart-store | add/remove/quantity limits, stock clamping, reconcile with live stock, coupon, saved-cart restore and corruption handling |
| catalogue-data | all 14 real products: unique slugs/SKUs, sizes ascending in price, 4 best sellers, passes the admin form's own validation |
| site-structure | every nav link points to a real page, required pages exist, shipping/reservation settings sane, `.env.example` documents every env var the code reads, no secrets committed |

## What is covered (database, `tests/integration`)

Order numbers never repeat under 20 simultaneous checkouts; `markOrderPaid` is exactly-once under 6 simultaneous
callers; wrong amount / wrong currency are refused; payment after the stock hold expired either re-takes the stock
or flags "REFUND NEEDED"; stock is released once only; expired reservations are cancelled and paid orders are never
touched; duplicate and failed webhooks.

## Not covered yet (next tier)

- React component tests (cart drawer, product page) need `jsdom` + `@testing-library/react`.
- End-to-end browser tests (browse -> add to cart -> checkout -> admin ships it) need Playwright and test keys for Clerk/Razorpay.
