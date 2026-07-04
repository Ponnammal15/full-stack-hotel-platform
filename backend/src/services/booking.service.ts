import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';

export interface BookingRow {
  id: number;
  reference: string;
  customer_id: number;
  hotel_id: number;
  check_in_date: string;
  check_out_date: string;
  guests: number;
  subtotal: string;
  discount: string;
  taxes: string;
  total_amount: string;
  booking_status: string;
  created_at: string;
}

/** Availability check for a hotel + date range (used by GET /rooms/availability). */
export async function availableRooms(hotelId: number, checkIn: string, checkOut: string) {
  return query(
    `SELECT r.id, r.room_number, r.room_type, r.capacity, r.price
     FROM rooms r
     WHERE r.hotel_id = $1
       AND r.availability_status
       AND NOT EXISTS (
         SELECT 1 FROM booking_rooms br
         WHERE br.room_id = r.id
           AND br.stay && daterange($2::date, $3::date)
       )
     ORDER BY r.price`,
    [hotelId, checkIn, checkOut]
  );
}

/**
 * Delegates to the sp_create_booking stored procedure, which locks the rooms
 * (FOR UPDATE), re-checks overlap, validates the coupon and computes totals
 * atomically. The GiST EXCLUDE constraint is the final race-condition guard.
 */
export async function createBooking(input: {
  customerId: number;
  hotelId: number;
  roomIds: number[];
  checkIn: string;
  checkOut: string;
  guests: number;
  couponCode?: string | null;
}) {
  const row = await queryOne<BookingRow>(
    `SELECT * FROM sp_create_booking($1, $2, $3::bigint[], $4::date, $5::date, $6::smallint, $7)`,
    [
      input.customerId,
      input.hotelId,
      input.roomIds,
      input.checkIn,
      input.checkOut,
      input.guests,
      input.couponCode ?? null,
    ]
  );
  if (!row) throw ApiError.badRequest('Booking could not be created');
  return row;
}

const TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: ['checked_out'],
  checked_out: [],
  cancelled: [],
};

export async function updateBookingStatus(bookingId: number, status: string) {
  const booking = await queryOne<BookingRow>('SELECT * FROM bookings WHERE id = $1', [bookingId]);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!TRANSITIONS[booking.booking_status]?.includes(status)) {
    throw ApiError.conflict(
      `Cannot transition booking from '${booking.booking_status}' to '${status}'`
    );
  }
  // Cancellation refunds + room release are handled by the bookings_refund trigger.
  return queryOne<BookingRow>(
    'UPDATE bookings SET booking_status = $1 WHERE id = $2 RETURNING *',
    [status, bookingId]
  );
}

export async function bookingsForCustomer(customerId: number, page: number, limit: number) {
  return query(
    `SELECT b.*, h.hotel_name, h.city,
            p.payment_method, p.payment_status, p.transaction_id
     FROM bookings b
     JOIN hotels h ON h.id = b.hotel_id
     LEFT JOIN payments p ON p.booking_id = b.id
     WHERE b.customer_id = $1
     ORDER BY b.created_at DESC
     LIMIT $2 OFFSET $3`,
    [customerId, limit, (page - 1) * limit]
  );
}

export async function getBooking(bookingId: number) {
  const booking = await queryOne<BookingRow>(
    `SELECT b.*, h.hotel_name, h.city,
            json_agg(json_build_object('roomId', br.room_id)) AS rooms
     FROM bookings b
     JOIN hotels h ON h.id = b.hotel_id
     LEFT JOIN booking_rooms br ON br.booking_id = b.id
     WHERE b.id = $1
     GROUP BY b.id, h.hotel_name, h.city`,
    [bookingId]
  );
  if (!booking) throw ApiError.notFound('Booking not found');
  return booking;
}
