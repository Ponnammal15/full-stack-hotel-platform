# StayHub — Hotel Booking Platform

A production-style hotel booking platform (Booking.com / Airbnb style) with hotel search & filters,
real-time room availability, multi-room booking, coupons, simulated Stripe/Razorpay/UPI payments,
verified reviews, RBAC (Customer · Owner · Staff · Admin) and a full admin dashboard with reports.

> **How this repo is organised:**
> - The deployed demo runs as a single React + Vite + Tailwind app; `src/lib/store.ts` mirrors the
>   backend behaviour client-side (localStorage persistence) so the product is fully explorable
>   without a server.
> - **`backend/`** contains the real, runnable **Express + TypeScript REST API** (JWT auth with
>   rotating refresh tokens, RBAC, Stripe/Razorpay, Zod validation, Swagger docs) — see
>   `backend/README.md`.
> - **`database/`** contains the production PostgreSQL scripts the API runs on.

## Demo accounts

| Role     | Email              | Password  |
|----------|--------------------|-----------|
| Admin    | admin@stayhub.com  | admin123  |
| Owner    | owner@stayhub.com  | owner123  |
| Staff    | staff@stayhub.com  | staff123  |
| Customer | aisha@example.com  | password  |

Coupons to try at checkout: `WELCOME10` (first booking only), `SUMMER25`, `FESTIVE15`.

## Features

- **Auth & RBAC** — register/login, forgot-password flow, simulated JWT access tokens with
  rotating refresh tokens, role-gated navigation and dashboard tabs.
- **Hotel discovery** — hero search, featured hotels, popular destinations, full filter panel
  (city, price range, rating, amenities, room type), sorting and pagination.
- **Booking engine** — per-room, per-date availability with overlap detection, multi-room
  selection, 12% tax computation, status lifecycle
  `pending → confirmed → checked_in → checked_out` (+ `cancelled` with automatic refund).
- **Payments** — Stripe, Razorpay, UPI, card and net-banking checkout flows with transaction IDs,
  receipts and refund processing.
- **Reviews** — add / edit / delete, star ratings, "verified stay" badges, hotel averages
  recomputed automatically.
- **Coupons** — percentage discounts, expiry dates, first-booking-only rules, admin CRUD.
- **Admin dashboard** — KPI cards (hotels, rooms, customers, bookings, revenue, occupancy),
  6-month revenue & booking charts, management tables for bookings / hotels / users / coupons /
  reviews / payments, staff check-in & check-out actions, CSV report exports
  (revenue, bookings, customers, hotel performance).

## Project layout

```
src/
├── App.tsx                # hash router + route guards
├── types.ts               # domain models
├── data/seed.ts           # seed dataset (hotels, rooms, users, coupons…)
├── lib/store.ts           # service layer: auth, search, availability, bookings, payments, reports
├── lib/router.ts          # lightweight hash router
├── context/AuthContext.tsx# session + token refresh simulation
├── components/            # layout, cards, UI primitives
└── pages/                 # Home, Hotels, HotelDetail, Checkout, Bookings, Auth, Admin, Offers

backend/                    # runnable Express + TypeScript REST API
├── src/app.ts              # helmet, CORS, rate limiting, swagger, raw-body Stripe webhook
├── src/server.ts           # bootstrap + graceful shutdown
├── src/config/             # env + pg connection pool
├── src/middleware/         # authenticate (JWT) · authorize (RBAC) · zod validate · errors
├── src/routes/             # /auth /hotels /bookings /payments /reviews /coupons /users /staff /dashboard /reports
├── src/controllers/        # thin HTTP handlers
├── src/services/           # auth (bcrypt + refresh rotation) · booking (stored proc) · payments (Stripe/Razorpay)
├── src/validations/        # zod input schemas
└── .env.example            # all configuration

database/
├── schema.sql             # 3NF schema, enums, FKs, EXCLUDE anti-double-booking constraint, views
├── indexes.sql            # composite/partial/GiST/trigram indexes
├── triggers.sql           # rating recompute, review verification, auto-refund, audit log
├── procedures.sql         # sp_create_booking (atomic + locking), dashboard stats, search, reports
└── seed.sql               # bcrypt-hashed demo users, hotels, rooms, coupons
```

## Running the full stack

```bash
# API (terminal 1) — requires PostgreSQL
cd backend
cp .env.example .env
npm install && npm run db:setup && npm run dev   # http://localhost:4000/api/v1 + /api/docs

# Frontend (terminal 2)
npm install && npm run dev                        # http://localhost:5173
```

## Production database setup

```bash
createdb stayhub
psql -d stayhub -c 'CREATE EXTENSION IF NOT EXISTS citext; CREATE EXTENSION IF NOT EXISTS pg_trgm;'
psql -d stayhub -f database/schema.sql
psql -d stayhub -f database/indexes.sql
psql -d stayhub -f database/triggers.sql
psql -d stayhub -f database/procedures.sql
psql -d stayhub -f database/seed.sql
```

Key integrity guarantees:

- `booking_rooms` uses a **GiST EXCLUDE constraint** (`room_id WITH =, stay WITH &&`) so a room can
  never be double-booked, even under concurrent requests.
- `sp_create_booking` locks rooms with `FOR UPDATE`, validates coupons and computes totals
  atomically.
- Triggers keep hotel ratings in sync, verify reviews against completed stays, auto-refund
  payments on cancellation and write an audit trail for bookings & payments.

## Security posture (production API)

bcrypt(12) password hashing · short-lived JWT + rotating refresh tokens stored hashed ·
parameterized queries via ORM · input validation (zod) · helmet, CORS allow-list, rate limiting ·
RBAC middleware per route · audit logging · encrypted secrets via environment variables.

## Run locally

```bash
npm install
npm run dev      # development
npm run build    # production build (dist/index.html)
```
