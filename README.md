# Shop — multi-vendor marketplace

A platform where users open their own stores and sell products, and buyers purchase from several sellers in a single cart.

**Stack (T3):** Next.js 15 (App Router) · tRPC 11 · Drizzle ORM · PostgreSQL 17 (Docker Compose) · Auth.js v5 · Tailwind CSS 4 · Zod

## Quick start

Requires Node.js 20+, pnpm and Docker.

```bash
pnpm install
cp .env.example .env          # then set AUTH_SECRET: npx auth secret
pnpm db:setup                 # start Postgres → run migrations → seed demo data
pnpm dev                      # http://localhost:3000
```

### Demo accounts

All demo accounts use the password `password123`. In dev, `/login` shows a one-click sign-in button for each of them.

| Email               | Role   | What's there                          |
| ------------------- | ------ | ------------------------------------- |
| alice@example.com   | seller | Coffee Lab, Tea House                 |
| bob@example.com     | seller | Wood Craft                            |
| olena@example.com   | seller | Clay Studio                           |
| taras@example.com   | seller | Bike Dock                             |
| buyer@example.com   | buyer  | orders + a cart spanning three stores |
| maria@example.com   | buyer  | orders                                |
| ivan@example.com    | buyer  | orders                                |

Accounts are defined in `src/server/db/demo-accounts.ts`; stores, products and orders in `src/server/db/seed.ts`.
Demo sign-in buttons are always shown in dev and, in production, only with `DEMO_LOGIN=true`.
The passwords are public, so keep the flag off on a real deployment.

## Scripts

| Command            | What it does                                              |
| ------------------ | --------------------------------------------------------- |
| `pnpm db:up`       | start Postgres in Docker and wait for the healthcheck     |
| `pnpm db:down`     | stop the container (data stays in the volume)            |
| `pnpm db:generate` | generate an SQL migration from changes in `schema.ts`     |
| `pnpm db:migrate`  | apply migrations from `drizzle/`                          |
| `pnpm db:push`     | sync the schema without migrations (prototyping only)     |
| `pnpm db:seed`     | seed demo data (skipped if the database is not empty)    |
| `pnpm db:reset`    | truncate all tables and seed demo data again              |
| `pnpm db:setup`    | `db:up` + `db:migrate` + `db:seed`                        |
| `pnpm db:studio`   | Drizzle Studio, a GUI for the database                    |
| `pnpm typecheck`   | TypeScript type check                                     |

Re-seed demo data: `pnpm db:reset`. Drop the database including the schema: `docker compose down -v && pnpm db:setup`.

> `pnpm build` writes to the same `.next` folder as `pnpm dev`. Stop the dev server before building, or it will start returning 500s (fix: `rm -rf .next && pnpm dev`).

## Project structure

```
src/
├── app/                      # pages (App Router)
│   ├── page.tsx              # product catalog + search
│   ├── stores/               # store list and storefront /stores/[slug]
│   ├── products/[id]/        # product page, "add to cart"
│   ├── cart/                 # cart and checkout
│   ├── orders/               # buyer's orders
│   ├── dashboard/            # seller dashboard: stores, products, orders
│   └── (auth)/               # /login (incl. demo sign-in), /register
├── server/
│   ├── api/
│   │   ├── routers/          # tRPC: auth, store, product, cart, order
│   │   ├── ownership.ts      # "is this my store / product" checks
│   │   └── trpc.ts           # context, publicProcedure, protectedProcedure
│   ├── auth/                 # Auth.js: email + password, optional Discord
│   ├── demo.ts               # demo login feature flag
│   └── db/
│       ├── schema.ts         # Drizzle schema
│       ├── demo-accounts.ts  # demo accounts shared by seed and /login
│       └── seed.ts
├── lib/format.ts             # prices, order status labels and transitions
└── trpc/                     # tRPC clients for RSC and React
drizzle/                      # SQL migrations (committed)
docker-compose.yml            # Postgres
```

## Data model

- **user**: an account. `passwordHash` is set for email sign-in and is `null` for OAuth-only users.
- **store**: a user's store with a unique `slug` → `/stores/<slug>`. A user may own several stores.
- **product**: an item in a store. Price is stored in minor units (`priceCents`, kopecks for UAH); `stock` is the quantity on hand.
- **cart_item**: the cart, stored in the database (key: `userId + productId`).
- **order**: an order **from a single store**. At checkout, a cart with items from several sellers is split into one order per store.
- **order_item**: a snapshot of product name and price at purchase time, so later product edits don't rewrite order history.

### Order lifecycle

```
pending ──► paid ──► shipped ──► delivered
   │          │
   └──────────┴──► cancelled   (items are returned to stock)
```

The seller changes the status. The buyer can cancel an order while it is `pending`. Allowed transitions are defined in `sellerTransitions` (`src/lib/format.ts`) and enforced on the server.

Checkout (`order.checkout`) runs in a single transaction with `SELECT … FOR UPDATE` on the products, so two concurrent buyers can't buy more than is in stock.

## Authentication

- **Email + password** works out of the box (Auth.js Credentials, bcrypt, JWT sessions).
- **Demo sign-in** buttons on `/login` (see above), controlled by `DEMO_LOGIN`.
- **Discord** is enabled when `AUTH_DISCORD_ID` and `AUTH_DISCORD_SECRET` are set.
- `AUTH_TRUST_HOST=true` is required for `next start` and self-hosting behind a proxy.

## Not implemented yet

Left out on purpose to keep the base simple:

- online payments (LiqPay / Stripe / Monobank): sellers currently set `paid` by hand;
- image uploads (S3 / UploadThing): images are URLs for now;
- email notifications about new orders;
- categories, filters and catalog pagination;
- reviews and ratings;
- platform commission and seller payouts;
- store moderation and an admin role.
