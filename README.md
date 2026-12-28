# دلّة — Dallah Store

متجر قهوة مختصة (Arabic RTL storefront) built on **Node.js + Express 5 + PostgreSQL** with a **React 18 (Vite + TypeScript)** front end served by the same API process.

A second, independent build of an e-commerce storefront: same feature set as my Spring Boot store, but the whole backend is Express/Node, with a persistent PostgreSQL database instead of an in-memory/file database.

**Live:** https://dallah-store.vercel.app  
**Repo:** https://github.com/AhmedWal7d/dallah-store

---

## Stack

| Layer | Technology |
| --- | --- |
| API | Node.js 20+, Express 5, ES modules |
| Database | PostgreSQL (managed, persistent) via `pg` with SQL migrations |
| Auth | JWT (Bearer) + bcrypt password hashing, role-based admin guard |
| Validation | zod schemas per endpoint |
| Payments | Paymob Intention API (hosted unified checkout) + HMAC-SHA512 verification of callbacks and redirects |
| Front end | React 18, TypeScript, Vite, React Router, hand-written RTL CSS (no UI framework) |
| Hosting | Render (web service) + Neon (PostgreSQL) |

## Features

- **Catalogue**: categories, search, price/rating/roast filters, sorting, pagination, product pages with related items.
- **Cart**: guest cart in `localStorage`, merged into the server cart on sign-in, quantity limits against stock.
- **Accounts**: register/login, JWT session, profile and order history.
- **Checkout**: shipping form, server-side price and stock re-validation, order + order items written in one transaction.
- **Payments**: Paymob test mode. The server creates an Intention, redirects the customer to Paymob's hosted checkout, and marks the order paid **only** after verifying the HMAC-SHA512 signature of the redirect and of the transaction callback. Amount and Paymob order id are checked against the stored order. Every gateway event is stored in `payment_events`.
- **Admin area** (`/admin`): dashboard stats, product CRUD (with soft delete), order list and status changes.
- **Seed data**: 8 categories and 29 Arabic products with real copy, prices, roast levels and origins; seeded idempotently (`ON CONFLICT DO NOTHING`) so admin edits are never overwritten by a redeploy.

## Project layout

```
dallah-store/
├── server/
│   ├── db/migrations/001_init.sql   # schema
│   └── src/
│       ├── app.js                   # express app, static hosting, SPA fallback, error handler
│       ├── server.js                # boot: migrate → seed → listen
│       ├── config.js                # env configuration
│       ├── db/                      # pool, migrate, seed
│       ├── data/catalogue.js        # seed catalogue
│       ├── middleware/auth.js       # JWT sign/verify, requireAuth, requireAdmin
│       ├── routes/                  # auth, catalog, cart, favorites, orders, payments, admin
│       ├── services/                # cart totals, Paymob client + HMAC
│       └── utils/                   # ApiError, async handler, serializers
└── web/
    ├── public/img/                  # product photography (Unsplash license)
    └── src/
        ├── api.ts                   # fetch wrapper, JWT header, formatting
        ├── context/                 # AuthContext, CartContext (guest + server cart merge)
        ├── components/              # Layout, ProductCard
        ├── pages/                   # home, shop, product, cart, checkout, result, auth, account
        ├── admin/                   # dashboard, products, orders
        └── styles.css               # design system (cream/espresso/brass, RTL)
```

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | DB latency, Paymob configuration state |
| GET | `/api/categories` | active categories + product counts |
| GET | `/api/products` | `category,q,minPrice,maxPrice,minRating,roast,sort,page,limit` |
| GET | `/api/products/facets` | price range, categories, roast levels |
| GET | `/api/products/:slug` | product + related |
| POST | `/api/auth/register` · `/api/auth/login` | returns `{ token, user }` |
| GET | `/api/auth/me` | current user |
| GET/POST/PATCH/DELETE | `/api/cart`, `/api/cart/items`, `/api/cart/items/:productId` | server cart |
| POST | `/api/cart/merge` | merge guest cart after login |
| POST | `/api/checkout` | creates order, returns Paymob `checkoutUrl` |
| GET | `/api/orders`, `/api/orders/:reference` | own orders |
| GET | `/api/payments/paymob/return` | verifies redirect HMAC → marks paid → redirects to the store |
| POST | `/api/payments/paymob/webhook` | verifies callback HMAC → updates order |
| GET/POST/PUT/DELETE | `/api/admin/products...`, `/api/admin/categories...`, `/api/admin/orders...` | admin only |
| POST | `/api/newsletter` | stores a storefront email signup |

## Running locally

```bash
cp server/.env.example server/.env    # fill DATABASE_URL, JWT_SECRET, admin + Paymob keys
npm --prefix server install
npm --prefix web install
npm --prefix server run migrate       # apply SQL migrations (also applied manually to the live DB)
npm --prefix server run seed          # seed catalogue + admin account
npm --prefix server run dev           # API on :4000
npm --prefix web run dev              # Vite on :5173 (proxies /api)
```

Production build (what Vercel runs, via `api/index.js` + `vercel.json`):

```bash
npm run build     # installs server deps, builds the React app into web/dist
npm start         # Express serves the API and web/dist on $PORT
```

## Environment variables

| Key | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `DATABASE_SSL` | `true` for managed Postgres |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | token signing |
| `PUBLIC_BASE_URL` | public origin, used for Paymob return/webhook URLs |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | admin account created on first boot |
| `SHIPPING_FLAT_CENTS`, `FREE_SHIPPING_OVER_CENTS` | shipping rules (piastres) |
| `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_INTEGRATION_ID` | Paymob (test mode) |

Secrets live only in environment variables; `.env` is git-ignored and nothing sensitive is committed.

## Demo access

- Customer: register any account from the site (e.g. `sara.live@dallah.store` / `LiveDemo123`)
- Admin: `admin@dallah.store` / `DallahAdmin!2026`
- Test card (Paymob sandbox): `5123 4567 8901 2346` · `01/39` · CVV `123`

## Notes

- Prices are stored in piastres (EGP cents) as integers; formatting happens in the UI.
- The database is a managed PostgreSQL instance, so data survives redeploys (unlike a file-based H2 database).
- Product photos are from Unsplash (free license) and are served locally from `web/public/img`.
