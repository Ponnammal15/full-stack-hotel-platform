-- =====================================================================
-- StayHub — Triggers
-- =====================================================================

-- 1. Keep updated_at fresh on users
CREATE OR REPLACE FUNCTION trg_touch_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER users_touch BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- 2. Recompute hotel rating whenever reviews change
CREATE OR REPLACE FUNCTION trg_recompute_hotel_rating() RETURNS trigger AS $$
DECLARE
  hid BIGINT := COALESCE(NEW.hotel_id, OLD.hotel_id);
BEGIN
  UPDATE hotels h SET
    rating       = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE hotel_id = hid), 0),
    review_count = (SELECT COUNT(*) FROM reviews WHERE hotel_id = hid)
  WHERE h.id = hid;
  RETURN NULL;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER reviews_rating AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION trg_recompute_hotel_rating();

-- 3. Mark reviews "verified" when the guest has a completed stay
CREATE OR REPLACE FUNCTION trg_verify_review() RETURNS trigger AS $$
BEGIN
  NEW.verified := EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.customer_id = NEW.customer_id
      AND b.hotel_id    = NEW.hotel_id
      AND b.booking_status = 'checked_out');
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER reviews_verify BEFORE INSERT OR UPDATE ON reviews
FOR EACH ROW EXECUTE FUNCTION trg_verify_review();

-- 4. Auto-refund payment when a paid booking is cancelled
CREATE OR REPLACE FUNCTION trg_refund_on_cancel() RETURNS trigger AS $$
BEGIN
  IF NEW.booking_status = 'cancelled' AND OLD.booking_status <> 'cancelled' THEN
    UPDATE payments SET payment_status = 'refunded'
    WHERE booking_id = NEW.id AND payment_status = 'succeeded';
    -- release the room date-ranges so they become bookable again
    DELETE FROM booking_rooms WHERE booking_id = NEW.id;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_refund AFTER UPDATE OF booking_status ON bookings
FOR EACH ROW EXECUTE FUNCTION trg_refund_on_cancel();

-- 5. Audit trail for sensitive tables
CREATE OR REPLACE FUNCTION trg_audit() RETURNS trigger AS $$
BEGIN
  INSERT INTO audit_logs (action, entity, entity_id, payload)
  VALUES (TG_OP, TG_TABLE_NAME,
          COALESCE(NEW.id, OLD.id),
          to_jsonb(COALESCE(NEW, OLD)));
  RETURN NULL;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_audit AFTER INSERT OR UPDATE OR DELETE ON bookings
FOR EACH ROW EXECUTE FUNCTION trg_audit();

CREATE TRIGGER payments_audit AFTER INSERT OR UPDATE OR DELETE ON payments
FOR EACH ROW EXECUTE FUNCTION trg_audit();
