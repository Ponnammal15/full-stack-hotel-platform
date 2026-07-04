-- =====================================================================
-- StayHub — Seed Data
-- Passwords below are bcrypt hashes of the demo passwords
-- (admin123 / owner123 / staff123 / password)
-- =====================================================================

BEGIN;

INSERT INTO users (name, email, password_hash, phone, role, email_verified) VALUES
('Admin User',   'admin@stayhub.com', crypt('admin123', gen_salt('bf', 12)), '+1 555-0100', 'admin',    TRUE),
('Olivia Owner', 'owner@stayhub.com', crypt('owner123', gen_salt('bf', 12)), '+1 555-0101', 'owner',    TRUE),
('Sam Staff',    'staff@stayhub.com', crypt('staff123', gen_salt('bf', 12)), '+1 555-0102', 'staff',    TRUE),
('Aisha Verma',  'aisha@example.com', crypt('password', gen_salt('bf', 12)), '+91 98200 12345', 'customer', TRUE),
('Rohan Mehta',  'rohan@example.com', crypt('password', gen_salt('bf', 12)), '+91 98200 67890', 'customer', TRUE),
('Emily Carter', 'emily@example.com', crypt('password', gen_salt('bf', 12)), '+1 555-0199', 'customer', TRUE);

INSERT INTO customers (user_id, address, date_of_birth, gender) VALUES
(4, '14 Hill Road, Mumbai',    '1993-04-12', 'female'),
(5, '221 MG Road, Bengaluru',  '1990-11-02', 'male'),
(6, '89 5th Ave, New York',    '1988-07-19', 'female');

INSERT INTO hotels (owner_id, hotel_name, description, address, city, state, country, featured) VALUES
(2, 'Azure Palms Resort & Spa',  'Beachfront sanctuary with palm-lined pools and a world-class spa.', '12 Marine Drive', 'Goa', 'Goa', 'India', TRUE),
(2, 'The Grand Meridian',        'Iconic city-center landmark blending timeless elegance with modern luxury.', '450 Park Avenue', 'New York', 'NY', 'USA', TRUE),
(2, 'Serenity Bay Villas',       'Private pool villas nestled in tropical gardens with mountain views.', 'Jl. Raya Ubud 88', 'Bali', 'Bali', 'Indonesia', TRUE),
(2, 'Maharaja Heritage Palace',  'Restored 18th-century palace with royal hospitality in the Pink City.', 'Amber Fort Road', 'Jaipur', 'Rajasthan', 'India', TRUE),
(2, 'Skyline Marina Towers',     'Ultra-modern high-rise overlooking the marina with infinity pools.', 'Marina Walk, Tower 3', 'Dubai', 'Dubai', 'UAE', FALSE),
(2, 'Riviera Boutique Hotel',    'Intimate Mediterranean escape with whitewashed terraces.', '24 Elounda Coast', 'Crete', 'Crete', 'Greece', FALSE);

INSERT INTO amenities (name) VALUES
('Pool'), ('Spa'), ('WiFi'), ('Gym'), ('Restaurant'), ('Bar'),
('Beach Access'), ('Parking'), ('Room Service'), ('Airport Shuttle');

INSERT INTO hotel_amenities
SELECT h.id, a.id FROM hotels h CROSS JOIN amenities a
WHERE a.name IN ('Pool', 'WiFi', 'Restaurant');

-- rooms: 3 Standard + 2 each of Deluxe / Suite / Executive per hotel
INSERT INTO rooms (hotel_id, room_number, room_type, capacity, price)
SELECT h.id,
       t.prefix || n,
       t.rtype::room_type,
       t.cap,
       ROUND(t.mult * (100 + h.id * 25), 2)
FROM hotels h
CROSS JOIN (VALUES
    ('10', 'Standard', 2, 1.0), ('20', 'Deluxe', 2, 1.6),
    ('30', 'Suite',    4, 2.6), ('40', 'Executive', 3, 3.4)
) AS t(prefix, rtype, cap, mult)
CROSS JOIN generate_series(1, 2) n;

INSERT INTO coupons (code, discount_percentage, expiry_date, status, description, first_booking_only) VALUES
('WELCOME10', 10, CURRENT_DATE + 365, 'active', 'First booking discount for new guests', TRUE),
('SUMMER25',  25, CURRENT_DATE + 60,  'active', 'Seasonal summer getaway offer', FALSE),
('FESTIVE15', 15, CURRENT_DATE + 30,  'active', 'Festive season special', FALSE),
('WINTER20',  20, CURRENT_DATE - 10,  'inactive', 'Expired winter offer', FALSE);

-- sample completed booking + payment + verified review
SELECT sp_create_booking(4, 1, ARRAY[(SELECT id FROM rooms WHERE hotel_id = 1 LIMIT 1)],
                         CURRENT_DATE - 40, CURRENT_DATE - 36, 2::smallint, NULL);
UPDATE bookings SET booking_status = 'checked_out' WHERE customer_id = 4;

INSERT INTO payments (booking_id, payment_method, amount, payment_status, transaction_id, paid_at)
SELECT id, 'stripe', total_amount, 'succeeded', 'pi_seed_' || id, now() - INTERVAL '40 days'
FROM bookings WHERE customer_id = 4;

INSERT INTO reviews (customer_id, hotel_id, rating, review_text) VALUES
(4, 1, 5, 'Sunset views from the infinity pool were unreal. Staff remembered our names from day one.'),
(5, 3, 5, 'Our private villa felt like paradise. Morning yoga was magical.'),
(6, 2, 5, 'Impeccable service and an unbeatable Manhattan location.');

INSERT INTO staff (user_id, hotel_id, designation) VALUES
(3, 1, 'Front Desk Manager');

COMMIT;
