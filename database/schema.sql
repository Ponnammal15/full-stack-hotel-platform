-- =====================================================================
-- StayHub Hotel Booking Platform — PostgreSQL Schema (3NF)
-- Run: psql -U postgres -d stayhub -f schema.sql
-- =====================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- gen_random_uuid, crypt
CREATE EXTENSION IF NOT EXISTS "btree_gist";    -- exclusion constraints

-- ---------- enums ----------
CREATE TYPE user_role       AS ENUM ('customer', 'owner', 'staff', 'admin');
CREATE TYPE room_type       AS ENUM ('Standard', 'Deluxe', 'Suite', 'Executive');
CREATE TYPE booking_status  AS ENUM ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled');
CREATE TYPE payment_status  AS ENUM ('pending', 'succeeded', 'failed', 'refunded');
CREATE TYPE payment_method  AS ENUM ('stripe', 'razorpay', 'upi', 'card', 'netbanking');
CREATE TYPE coupon_status   AS ENUM ('active', 'inactive');

-- ---------- users ----------
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120)  NOT NULL,
    email           CITEXT        NOT NULL UNIQUE,
    password_hash   VARCHAR(255)  NOT NULL,            -- bcrypt, 12 rounds
    phone           VARCHAR(20),
    role            user_role     NOT NULL DEFAULT 'customer',
    email_verified  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE customers (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    address        TEXT,
    date_of_birth  DATE,
    gender         VARCHAR(20)
);

-- ---------- hotels & rooms ----------
CREATE TABLE hotels (
    id           BIGSERIAL PRIMARY KEY,
    owner_id     BIGINT       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    hotel_name   VARCHAR(200) NOT NULL,
    description  TEXT,
    address      VARCHAR(255) NOT NULL,
    city         VARCHAR(100) NOT NULL,
    state        VARCHAR(100),
    country      VARCHAR(100) NOT NULL,
    rating       NUMERIC(2,1) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
    review_count INT          NOT NULL DEFAULT 0,
    featured     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE hotel_images (
    id        BIGSERIAL PRIMARY KEY,
    hotel_id  BIGINT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
    url       TEXT   NOT NULL,
    position  INT    NOT NULL DEFAULT 0
);

CREATE TABLE amenities (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE hotel_amenities (
    hotel_id   BIGINT NOT NULL REFERENCES hotels(id)    ON DELETE CASCADE,
    amenity_id INT    NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (hotel_id, amenity_id)
);

CREATE TABLE rooms (
    id                  BIGSERIAL PRIMARY KEY,
    hotel_id            BIGINT       NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
    room_number         VARCHAR(10)  NOT NULL,
    room_type           room_type    NOT NULL,
    capacity            SMALLINT     NOT NULL CHECK (capacity > 0),
    price               NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    availability_status BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (hotel_id, room_number)
);

-- ---------- coupons ----------
CREATE TABLE coupons (
    id                  BIGSERIAL PRIMARY KEY,
    code                VARCHAR(30)  NOT NULL UNIQUE,
    discount_percentage NUMERIC(4,1) NOT NULL CHECK (discount_percentage BETWEEN 0 AND 90),
    expiry_date         DATE         NOT NULL,
    status              coupon_status NOT NULL DEFAULT 'active',
    description         TEXT,
    first_booking_only  BOOLEAN      NOT NULL DEFAULT FALSE
);

-- ---------- bookings ----------
CREATE TABLE bookings (
    id             BIGSERIAL PRIMARY KEY,
    reference      VARCHAR(20)   NOT NULL UNIQUE,
    customer_id    BIGINT        NOT NULL REFERENCES users(id)  ON DELETE RESTRICT,
    hotel_id       BIGINT        NOT NULL REFERENCES hotels(id) ON DELETE RESTRICT,
    check_in_date  DATE          NOT NULL,
    check_out_date DATE          NOT NULL,
    guests         SMALLINT      NOT NULL DEFAULT 1,
    subtotal       NUMERIC(12,2) NOT NULL,
    discount       NUMERIC(12,2) NOT NULL DEFAULT 0,
    coupon_id      BIGINT        REFERENCES coupons(id),
    taxes          NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount   NUMERIC(12,2) NOT NULL,
    booking_status booking_status NOT NULL DEFAULT 'pending',
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK (check_out_date > check_in_date)
);

-- junction: one booking may hold several rooms.
-- The EXCLUDE constraint makes double-booking impossible at the DB level.
CREATE TABLE booking_rooms (
    booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    room_id    BIGINT NOT NULL REFERENCES rooms(id)    ON DELETE RESTRICT,
    stay       DATERANGE NOT NULL,
    PRIMARY KEY (booking_id, room_id),
    EXCLUDE USING gist (room_id WITH =, stay WITH &&)
);

-- ---------- payments ----------
CREATE TABLE payments (
    id             BIGSERIAL PRIMARY KEY,
    booking_id     BIGINT         NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    payment_method payment_method NOT NULL,
    amount         NUMERIC(12,2)  NOT NULL,
    payment_status payment_status NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100)   UNIQUE,
    paid_at        TIMESTAMPTZ
);

-- ---------- reviews ----------
CREATE TABLE reviews (
    id          BIGSERIAL PRIMARY KEY,
    customer_id BIGINT   NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
    hotel_id    BIGINT   NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
    rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    verified    BOOLEAN  NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (customer_id, hotel_id)
);

-- ---------- staff ----------
CREATE TABLE staff (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT UNIQUE NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
    hotel_id    BIGINT        NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
    designation VARCHAR(80),
    permissions JSONB NOT NULL DEFAULT '{"bookings": true, "checkin": true, "support": true}'
);

-- ---------- audit log ----------
CREATE TABLE audit_logs (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action     VARCHAR(60) NOT NULL,
    entity     VARCHAR(60) NOT NULL,
    entity_id  BIGINT,
    payload    JSONB,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- views ----------
CREATE VIEW v_hotel_summary AS
SELECT h.id, h.hotel_name, h.city, h.country, h.rating, h.review_count,
       COUNT(r.id)                       AS total_rooms,
       MIN(r.price)                      AS min_price,
       COALESCE(SUM(b.total_amount) FILTER (WHERE b.booking_status <> 'cancelled'), 0) AS lifetime_revenue
FROM hotels h
LEFT JOIN rooms r    ON r.hotel_id = h.id AND r.availability_status
LEFT JOIN bookings b ON b.hotel_id = h.id
GROUP BY h.id;

CREATE VIEW v_occupancy_today AS
SELECT h.id AS hotel_id, h.hotel_name,
       COUNT(DISTINCT br.room_id)::float / NULLIF(COUNT(DISTINCT r.id), 0) * 100 AS occupancy_pct
FROM hotels h
JOIN rooms r ON r.hotel_id = h.id
LEFT JOIN booking_rooms br ON br.room_id = r.id AND br.stay @> CURRENT_DATE
LEFT JOIN bookings b ON b.id = br.booking_id AND b.booking_status IN ('confirmed','checked_in')
GROUP BY h.id;

COMMIT;
