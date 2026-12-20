# Scentelle Love

**Scentelle Love is a full-stack, responsive candle storefront for customers who want to discover fragrances and place orders, with a protected admin workspace for catalog and fulfillment operations.**

## Key Features

### Storefront
- Featured product landing page and scent-family discovery
- Catalog search across names, descriptions, and fragrance notes
- Filters for category, scent family, wax type, price, and stock
- Sorting, pagination, related products, and variant selection
- Product pages with burn time, wax, wick, scent pyramid, reviews, stock, and JSON-LD SEO
- Persistent cart with stock/price reconciliation
- Coupon support for percentage or fixed discounts, minimum spend, expiry, and usage limits
- Free-shipping threshold with live shipping progress
- Guest and signed-in checkout for India, with saved addresses for customers
- Private, token-protected order-status pages
- Shipping, refund, privacy, terms, contact, and candle-care pages
- Newsletter signup with duplicate protection and honeypot handling

### Payments and Orders
- Razorpay order creation and signed payment callbacks
- Stripe Checkout hosted sessions
- Provider configuration at runtime, allowing one or both providers
- Signed Stripe and Razorpay webhooks
- Idempotent webhook event processing
- Atomic stock reservation and guard against overselling
- Automatic cancellation and inventory release for expired unpaid holds
- Private order access tokens
- Order confirmation and shipping emails through Resend
- Race-safe order-state transitions and paid-order refund tracking

### Administration
- Clerk-protected `/admin` routes with database-backed `ADMIN` roles
- First-admin bootstrap through an allowlist of emails
- Dashboard revenue, order, shipping, subscriber, and low-stock metrics
- Product and variant CRUD, archiving, stock, imagery, and featured status
- Category management
- Coupon creation, activation, limits, expiry, and deletion safeguards
- Order search/filtering and fulfillment transitions
- Shipping and tracking updates
- Subscriber list and CSV export
- Admin-only UploadThing image uploads

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 App Router, React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 3, CSS variables, Radix UI primitives |
| Forms | React Hook Form, Zod, Hook Resolver |
| State | Zustand with validated `localStorage` persistence |
| Authentication | Clerk |
| Database | PostgreSQL (Neon or Supabase-compatible) |
| ORM | Prisma 6 |
| Payments | Razorpay REST API and Stripe Checkout REST API |
| Files | UploadThing |
| Email | Resend with React Email components |
| Animation | Framer Motion |
| UI feedback | Sonner |
| Deployment | Vercel configuration and cron |

## Architecture

```mermaid
flowchart LR
    Browser[Browser / Customer] --> Next[Next.js App Router]
    Admin[Admin Browser] --> Next
    Next --> Clerk[Clerk Authentication]
    Next --> Server[Server Actions + Route Handlers]
    Server --> Prisma[Prisma ORM]
    Prisma --> Postgres[(PostgreSQL)]
    Server --> Razorpay[Razorpay]
    Server --> Stripe[Stripe]
    Razorpay -->|Signed webhooks| Server
    Stripe -->|Signed webhooks| Server
    Server --> UploadThing[UploadThing]
    Server --> Resend[Resend Email]
    Vercel[Vercel Cron] -->|Daily stock sweep| Server
```

The application uses server-rendered pages and Server Actions for database operations, while the cart remains client-side in validated, persisted Zustand state. The server rechecks prices, stock, coupon eligibility, and order totals at checkout; browser values are not trusted.

## Technical Decisions

- **PostgreSQL + Prisma:** A relational model fits products, variants, inventory, users, addresses, coupons, and order history, while Prisma provides typed queries and guarded transactions.
- **Integer minor units:** Prices and totals are stored as paise/cents as `Int` values. Shipping and coupon calculations use shared integer-based helpers to avoid floating-point currency errors.
- **Database-backed stock reservations:** Checkout decrements inventory atomically inside the order transaction. Expired unpaid holds are released by checkout sweeps and a Vercel cron job.
- **Idempotent payment handling:** Both webhook endpoints record processed event IDs. Separate Razorpay callback and webhook confirmation paths converge on a guarded payment-state transition.
- **Two optional payment providers:** Razorpay and Stripe are both implemented, and the checkout UI exposes only providers whose credentials are configured.
- **Clerk plus a local user role:** Clerk owns sign-in state, while Prisma stores the application user and the source-of-truth `ADMIN` role. The database-first role guard protects pages and server mutations.
- **Private order-status links:** Sequential order numbers are paired with HMAC-signed access tokens, keeping customer status links unguessable.
- **Local persistent cart:** Zustand avoids unnecessary server writes for cart state and reconciles it against live inventory and prices.

No pgvector or vector database is used in this repository.

## Project Structure

```text
.
├── prisma/
│   ├── schema.prisma       # PostgreSQL models and enums
│   └── seed.ts             # Development catalog, coupons, and reviews
├── public/seed/            # Local seed artwork
├── scripts/                # Seed image generation
├── src/
│   ├── app/
│   │   ├── (auth)/         # Clerk sign-in and sign-up
│   │   ├── (store)/        # Storefront, catalog, cart, checkout, account
│   │   ├── admin/          # Protected admin pages and CSV export
│   │   ├── api/            # Webhooks, cron, user, and upload routes
│   │   └── actions/        # Mutating Server Actions
│   ├── components/
│   │   ├── admin/          # Admin forms and UI
│   │   ├── store/          # Storefront components
│   │   └── ui/             # Reusable UI primitives
│   ├── hooks/              # Cart, catalog, and media hooks
│   ├── lib/
│   │   ├── payments/       # Razorpay and Stripe integrations
│   │   ├── queries/        # Catalog and admin Prisma queries
│   │   └── validations/    # Zod schemas
│   └── emails/             # React Email templates
├── .env.example
├── next.config.ts
└── vercel.json             # Daily stock-release cron
```

## Local Setup

### Prerequisites

- Node.js 18.18 or newer
- npm
- PostgreSQL, or a hosted PostgreSQL database from Neon/Supabase
- Clerk application
- At least one payment provider: Razorpay or Stripe

### 1. Install and configure

```bash
git clone https://github.com/VIPUL070/scentelle-love.git
cd scentelle-love
npm install
cp .env.example .env.local
```

Fill `.env.local` with real local credentials. The application reads it during Prisma and Next.js commands.

Never commit `.env`, `.env.local`, or any provider credentials.

### 2. Configure PostgreSQL

Set `DATABASE_URL` to your pooled application connection and `DIRECT_URL` to the direct migration connection:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require&pgbouncer=true"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
```

For a standard local PostgreSQL instance:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ember_and_wick"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/ember_and_wick"
```

Push the schema to a development database:

```bash
npm run db:push
npm run db:seed
```

The seed creates sample categories, candles, variants, reviews, and coupon codes. It refuses to run when `NODE_ENV=production`.

To create and apply migrations during schema development:

```bash
npm run db:migrate
```

The repository does not currently contain a committed `prisma/migrations` directory. `db:push` is therefore the simplest existing setup path. Before production use, review and commit migrations created by Prisma.

Useful database commands:

```bash
npm run db:validate
npm run db:studio
npm run db:seed
```

### 3. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

The complete template is in [`.env.example`](.env.example).

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical application URL, defaults to `http://localhost:3000` |
| `NEXT_PUBLIC_STORE_NAME` | Recommended | Store name |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Recommended | Support/contact email |
| `NEXT_PUBLIC_LEGAL_NAME` | Recommended | Legal name shown on policies |
| `NEXT_PUBLIC_BUSINESS_ADDRESS` | Optional | Dispatch address shown on contact/policy pages |
| `DATABASE_URL` | Yes | Pooled PostgreSQL connection |
| `DIRECT_URL` | Yes | Direct PostgreSQL connection for Prisma migrations |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk browser publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk server secret |
| `CLERK_WEBHOOK_SECRET` | Reserved | Listed in the template, but no Clerk webhook route currently consumes it |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Clerk sign-in route |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Clerk sign-up route |
| `ADMIN_EMAILS` | Recommended | Comma-separated emails promoted to `ADMIN` on first use |
| `UPLOADTHING_TOKEN` | For admin uploads | UploadThing server token |
| `ORDER_ACCESS_SECRET` | Yes | HMAC signing secret for private order links |
| `CRON_SECRET` | For deployment cron | Bearer secret used by stock-release cron |
| `RAZORPAY_KEY_ID` | For Razorpay | Public Razorpay key |
| `RAZORPAY_KEY_SECRET` | For Razorpay | Razorpay secret used for callbacks and API calls |
| `RAZORPAY_WEBHOOK_SECRET` | For Razorpay webhooks | Verifies Razorpay webhook signatures |
| `STRIPE_SECRET_KEY` | For Stripe | Stripe server key |
| `STRIPE_WEBHOOK_SECRET` | For Stripe webhooks | Verifies Stripe webhook signatures |
| `RESEND_API_KEY` | For email | Resend API key |
| `EMAIL_FROM` | For email | Verified sender, for example `Orders <orders@example.com>` |

Generate the order and cron secrets with:

```bash
openssl rand -hex 32
```

Use the output for `ORDER_ACCESS_SECRET` and `CRON_SECRET`.

### Payment and webhook setup

Configure at least one provider. The checkout UI will list every provider whose required key pair is present.

**Razorpay**

Create a Razorpay order in test mode and configure a webhook endpoint at:

```text
https://YOUR_DOMAIN/api/webhooks/razorpay
```

Subscribe to `payment.captured`, `order.paid`, and `payment.failed`, and set `RAZORPAY_WEBHOOK_SECRET`.

**Stripe**

Create an endpoint in Stripe Dashboard pointing to:

```text
https://YOUR_DOMAIN/api/webhooks/stripe
```

Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`. Set `STRIPE_WEBHOOK_SECRET` to that endpoint's signing secret.

### Admin setup

1. Sign in through Clerk.
2. Add your exact lowercase or mixed-case email to `ADMIN_EMAILS`.
3. Visit `/admin`; the user is promoted to the database `ADMIN` role on first use.

The middleware requires a signed-in Clerk session for `/admin`, and server actions and layouts repeat database role checks.

## Development Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Generate Prisma client and create production build |
| `npm run start` | Start the production build |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run Next.js lint command |
| `npm run db:push` | Push `schema.prisma` directly to the database |
| `npm run db:migrate` | Create/apply a development Prisma migration |
| `npm run db:validate` | Validate Prisma schema |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:seed` | Seed safe local development data |

There is currently no automated test script or benchmark suite in `package.json`.

## API and Route Reference

This project primarily uses Next.js Server Actions for mutations. Public route handlers are:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/me` | Returns `{"isAdmin": true|false}` for the current Clerk session |
| `POST` | `/api/webhooks/razorpay` | Signed Razorpay payment webhook |
| `POST` | `/api/webhooks/stripe` | Signed Stripe checkout webhook |
| `GET` | `/api/cron/release-stock` | Protected daily sweep for expired stock reservations |
| `GET`/`POST` | `/api/uploadthing` | UploadThing file-upload handler |
| `GET` | `/admin/subscribers/export` | Admin-only subscriber CSV download |

Protected or private routes include `/admin/**`, `/account`, `/cart`, `/checkout`, and `/checkout/success`. The order-status page additionally requires a valid order-number HMAC token.

Example cron request:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://YOUR_DOMAIN/api/cron/release-stock"
```

The response is JSON containing the number of released orders:

```json
{"released": 0}
```

## Deployment

The repository includes `vercel.json` with a stock-release cron scheduled at `03:00 UTC` each day.

1. Import the repository into Vercel.
2. Set every required environment variable in the Vercel project.
3. Set `NEXT_PUBLIC_APP_URL` to the production origin.
4. Use PostgreSQL pooled `DATABASE_URL` and direct `DIRECT_URL`.
5. Add Clerk allowed production domains and redirect URLs.
6. Configure Stripe or Razorpay webhooks to the production routes above.
7. Configure UploadThing and Resend with production credentials.
8. Set `CRON_SECRET` and confirm Vercel sends it as `Authorization: Bearer <secret>`.
9. Run `npm run db:push` or an approved migration command against the production database before launch.
10. Deploy from the `main` branch.

For other Node hosting platforms, run `npm run build` and `npm run start`; configure Node.js, PostgreSQL, environment variables, webhooks, uploads, email, and scheduled invocation of `/api/cron/release-stock` manually.

## Measured Results

The repository does not include a benchmark, load-test, analytics dashboard, or measured production dataset. No accuracy, latency, cost, or user-count figures are claimed here. Before publishing portfolio metrics, capture:

- Core Web Vitals and catalog/API latency
- Checkout completion and payment-success rates
- Webhook processing latency and retry behavior
- Active users and order volume
- Hosting, database, payment, email, and media costs

## Known Limitations

- No automated test suite is included.
- The seed data and seed images are development placeholders.
- Checkout currently validates Indian addresses and stores INR as the application currency.
- Stripe supports hosted checkout, but no automatic refund execution is implemented; refunds are marked in the admin workflow.
- Paid, cancelled orders require an operator to refund the money in the gateway and then mark it refunded.
- The in-app cart is persisted locally and is reconciled against the server; it does not belong to a database guest session.
- Clerk and local database synchronization is lazy for signed-in users; the repository has no Clerk webhook sync route.
- `CLERK_WEBHOOK_SECRET` is present in `.env.example` but is not currently used.
- Email sending is best-effort and is skipped when Resend credentials are absent.
- The catalog loads up to 500 matching products and paginates in memory for price sorting.
- No migration directory is currently committed.
- Social URLs and policy values are defaults/placeholders and should be replaced before production use.