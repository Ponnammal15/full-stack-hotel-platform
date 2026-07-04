# StayHub Backend — REST API

Express + TypeScript + PostgreSQL API for the StayHub hotel booking platform.

## Quick start

```bash
# 1. Database (from repo root; requires PostgreSQL 14+)
createdb stayhub
psql -d stayhub -c 'CREATE EXTENSION IF NOT EXISTS citext; CREATE EXTENSION IF NOT EXISTS pg_trgm;'
cd backend && npm run db:setup     # runs ../database/*.sql in order

# 2. Configure
cp .env.example .env               # set DATABASE_URL, JWT secrets, Stripe/Razorpay keys

# 3. Run
npm install
npm run dev                        # http://localhost:4000/api/v1
```

- **Swagger docs:** http://localhost:4000/api/docs
- **Health check:** http://localhost:4000/health

## Architecture

```
src/
├── app.ts              # express app: helmet, CORS, rate limit, raw-body Stripe webhook, swagger
├── server.ts           # bootstrap, DB ping, graceful shutdown
├── config/             # env loading + pg connection pool (parameterized queries only)
├── middleware/         # authenticate (JWT), authorize (RBAC), zod validate, error handler
├── routes/             # /auth /hotels /bookings /payments /reviews /coupons /users /staff /dashboard /reports
├── controllers/        # thin HTTP layer
├── services/           # auth (bcrypt + rotating refresh tokens), booking (sp_create_booking), payments (Stripe/Razorpay)
├── validations/        # zod schemas (input validation & sanitization)
├── utils/              # ApiError, asyncHandler, jwt helpers
└── docs/               # OpenAPI spec
```

## Key design decisions

| Concern | Implementation |
|---|---|
| Auth | bcrypt(12) hashes; 15-min JWT access tokens; 7-day refresh tokens stored **hashed** in `refresh_tokens` and **rotated on every refresh** (reuse ⇒ revoked) |
| RBAC | `authorize('staff','owner','admin')` middleware per route; staff limited to check-in/out transitions |
| Double-booking | `sp_create_booking` locks rooms `FOR UPDATE` + GiST `EXCLUDE` constraint on `booking_rooms(room_id, stay)` — a 409 is returned on race collisions |
| Payments | Stripe PaymentIntents (webhook-confirmed with raw-body signature verification); Razorpay Orders via REST; UPI/card/netbanking routed through Razorpay in production |
| Refunds | Cancelling a booking triggers `bookings_refund` (auto-refund + room release); Stripe refunds issued via API |
| SQL injection | 100% parameterized queries through the pg pool — no string interpolation |
| Validation | zod schemas on every mutating endpoint (422 with field-level errors) |
| Rate limiting | Global limiter + stricter limiter on auth endpoints (brute-force protection) |
| Audit | `bookings` / `payments` writes captured by DB triggers into `audit_logs` |
| Reports | `/reports/:type?format=csv` streams CSV; JSON for dashboards |

## API summary

| Module | Endpoints |
|---|---|
| Auth | `POST /auth/register · login · refresh · logout · forgot-password · reset-password`, `GET /auth/me` |
| Hotels | `GET /hotels`, `/hotels/featured`, `/hotels/destinations`, `/hotels/:id`, `/hotels/:id/availability` |
| Bookings | `POST /bookings`, `GET /bookings/my`, `GET /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status`, `POST /bookings/:id/cancel` |
| Payments | `POST /payments`, `GET /payments/my`, `GET /payments`, `POST /payments/:bookingId/refund`, `POST /payments/webhook/stripe` |
| Reviews | `POST /reviews`, `GET /reviews/hotel/:hotelId`, `DELETE /reviews/:id` |
| Coupons | `GET /coupons`, `GET /coupons/validate/:code`, admin CRUD under `/coupons` |
| Admin | `GET /dashboard/stats`, `GET /dashboard/occupancy`, `/users`, `/staff`, `GET /reports/:type` |
