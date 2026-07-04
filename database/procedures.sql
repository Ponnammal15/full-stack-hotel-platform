-- =====================================================================
-- StayHub — Stored Procedures & Functions
-- =====================================================================

-- 1. Atomic booking creation with availability locking
CREATE OR REPLACE FUNCTION sp_create_booking(
    p_customer_id BIGINT,
    p_hotel_id    BIGINT,
    p_room_ids    BIGINT[],
    p_check_in    DATE,
    p_check_out   DATE,
    p_guests      SMALLINT,
    p_coupon_code VARCHAR DEFAULT NULL
) RETURNS bookings AS $$
DECLARE
    v_booking   bookings;
    v_coupon    coupons;
    v_subtotal  NUMERIC(12,2);
    v_discount  NUMERIC(12,2) := 0;
    v_taxes     NUMERIC(12,2);
    v_nights    INT := p_check_out - p_check_in;
    v_room_id   BIGINT;
BEGIN
    IF v_nights <= 0 THEN RAISE EXCEPTION 'check_out must be after check_in'; END IF;

    -- lock rooms to prevent race conditions
    PERFORM 1 FROM rooms WHERE id = ANY(p_room_ids) FOR UPDATE;

    -- availability check (the EXCLUDE constraint is the final guard)
    IF EXISTS (
        SELECT 1 FROM booking_rooms br
        WHERE br.room_id = ANY(p_room_ids)
          AND br.stay && daterange(p_check_in, p_check_out)
    ) THEN
        RAISE EXCEPTION 'One or more rooms are unavailable for the selected dates';
    END IF;

    SELECT SUM(price) * v_nights INTO v_subtotal
    FROM rooms WHERE id = ANY(p_room_ids);

    IF p_coupon_code IS NOT NULL THEN
        SELECT * INTO v_coupon FROM coupons
        WHERE code = upper(p_coupon_code) AND status = 'active' AND expiry_date >= CURRENT_DATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or expired coupon'; END IF;
        IF v_coupon.first_booking_only AND EXISTS (
            SELECT 1 FROM bookings WHERE customer_id = p_customer_id AND booking_status <> 'cancelled'
        ) THEN
            RAISE EXCEPTION 'Coupon valid for first bookings only';
        END IF;
        v_discount := ROUND(v_subtotal * v_coupon.discount_percentage / 100, 2);
    END IF;

    v_taxes := ROUND((v_subtotal - v_discount) * 0.12, 2);

    INSERT INTO bookings (reference, customer_id, hotel_id, check_in_date, check_out_date,
                          guests, subtotal, discount, coupon_id, taxes, total_amount, booking_status)
    VALUES ('SH-' || to_char(nextval('bookings_id_seq'), 'FM000000'),
            p_customer_id, p_hotel_id, p_check_in, p_check_out, p_guests,
            v_subtotal, v_discount, v_coupon.id, v_taxes,
            v_subtotal - v_discount + v_taxes, 'pending')
    RETURNING * INTO v_booking;

    FOREACH v_room_id IN ARRAY p_room_ids LOOP
        INSERT INTO booking_rooms (booking_id, room_id, stay)
        VALUES (v_booking.id, v_room_id, daterange(p_check_in, p_check_out));
    END LOOP;

    RETURN v_booking;
END $$ LANGUAGE plpgsql;

-- 2. Dashboard statistics (single round-trip)
CREATE OR REPLACE FUNCTION sp_dashboard_stats()
RETURNS TABLE (total_hotels BIGINT, total_rooms BIGINT, total_customers BIGINT,
               total_bookings BIGINT, total_revenue NUMERIC, occupancy_pct NUMERIC) AS $$
    SELECT
      (SELECT COUNT(*) FROM hotels),
      (SELECT COUNT(*) FROM rooms WHERE availability_status),
      (SELECT COUNT(*) FROM users WHERE role = 'customer'),
      (SELECT COUNT(*) FROM bookings),
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status = 'succeeded'),
      (SELECT COALESCE(COUNT(DISTINCT br.room_id)::numeric
              / NULLIF((SELECT COUNT(*) FROM rooms WHERE availability_status), 0) * 100, 0)
       FROM booking_rooms br
       JOIN bookings b ON b.id = br.booking_id
       WHERE br.stay @> CURRENT_DATE AND b.booking_status IN ('confirmed', 'checked_in'));
$$ LANGUAGE sql STABLE;

-- 3. Monthly revenue report (for charts / exports)
CREATE OR REPLACE FUNCTION sp_monthly_revenue(p_months INT DEFAULT 6)
RETURNS TABLE (month TEXT, bookings BIGINT, revenue NUMERIC) AS $$
    SELECT to_char(d, 'Mon YYYY'),
           COUNT(b.id),
           COALESCE(SUM(b.total_amount), 0)
    FROM generate_series(date_trunc('month', now()) - (p_months - 1) * INTERVAL '1 month',
                         date_trunc('month', now()), '1 month') d
    LEFT JOIN bookings b
      ON date_trunc('month', b.created_at) = d AND b.booking_status <> 'cancelled'
    GROUP BY d ORDER BY d;
$$ LANGUAGE sql STABLE;

-- 4. Paginated hotel search with filters (used by GET /api/v1/hotels)
CREATE OR REPLACE FUNCTION sp_search_hotels(
    p_q TEXT DEFAULT NULL, p_city TEXT DEFAULT NULL,
    p_min_price NUMERIC DEFAULT NULL, p_max_price NUMERIC DEFAULT NULL,
    p_min_rating NUMERIC DEFAULT NULL,
    p_limit INT DEFAULT 12, p_offset INT DEFAULT 0
) RETURNS SETOF v_hotel_summary AS $$
    SELECT * FROM v_hotel_summary v
    WHERE (p_q IS NULL OR v.hotel_name ILIKE '%' || p_q || '%' OR v.city ILIKE '%' || p_q || '%')
      AND (p_city IS NULL OR lower(v.city) = lower(p_city))
      AND (p_min_price IS NULL OR v.min_price >= p_min_price)
      AND (p_max_price IS NULL OR v.min_price <= p_max_price)
      AND (p_min_rating IS NULL OR v.rating >= p_min_rating)
    ORDER BY v.rating DESC, v.review_count DESC
    LIMIT p_limit OFFSET p_offset;
$$ LANGUAGE sql STABLE;
