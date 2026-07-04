-- =====================================================================
-- StayHub — Performance Indexes
-- =====================================================================

-- Auth lookups
CREATE INDEX idx_users_email_role        ON users (email, role);
CREATE INDEX idx_refresh_tokens_user     ON refresh_tokens (user_id) WHERE revoked_at IS NULL;

-- Hotel search (city + rating + featured are the hottest filters)
CREATE INDEX idx_hotels_city             ON hotels (lower(city));
CREATE INDEX idx_hotels_country_rating   ON hotels (country, rating DESC);
CREATE INDEX idx_hotels_featured         ON hotels (featured) WHERE featured;
CREATE INDEX idx_hotels_name_trgm        ON hotels USING gin (hotel_name gin_trgm_ops); -- requires pg_trgm

-- Room availability (composite; supports hotel page + pricing sort)
CREATE INDEX idx_rooms_hotel_type_price  ON rooms (hotel_id, room_type, price);
CREATE INDEX idx_rooms_active            ON rooms (hotel_id) WHERE availability_status;

-- Booking overlap checks & history (the GiST index also backs the EXCLUDE constraint)
CREATE INDEX idx_booking_rooms_room_stay ON booking_rooms USING gist (room_id, stay);
CREATE INDEX idx_bookings_customer_date  ON bookings (customer_id, created_at DESC);
CREATE INDEX idx_bookings_hotel_status   ON bookings (hotel_id, booking_status);
CREATE INDEX idx_bookings_checkin        ON bookings (check_in_date) WHERE booking_status IN ('pending','confirmed');

-- Payments & reporting
CREATE INDEX idx_payments_booking        ON payments (booking_id);
CREATE INDEX idx_payments_status_date    ON payments (payment_status, paid_at DESC);

-- Reviews
CREATE INDEX idx_reviews_hotel_created   ON reviews (hotel_id, created_at DESC);

-- Coupons
CREATE INDEX idx_coupons_code_active     ON coupons (code) WHERE status = 'active';

-- Audit
CREATE INDEX idx_audit_entity            ON audit_logs (entity, entity_id, created_at DESC);
