import type { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { query } from '../config/db';

/** POST /bookings — customer creates a booking (atomic, race-safe). */
export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking({
    customerId: req.user!.sub,
    hotelId: req.body.hotelId,
    roomIds: req.body.roomIds,
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    guests: req.body.guests,
    couponCode: req.body.couponCode,
  });
  // In production: enqueue confirmation email job here.
  res.status(201).json({ success: true, data: booking });
});

/** GET /bookings/my — booking history for the signed-in customer. */
export const myBookings = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);
  const items = await bookingService.bookingsForCustomer(req.user!.sub, page, limit);
  res.json({ success: true, data: { items, page, limit } });
});

/** GET /bookings/:id — owner of the booking, or staff/owner/admin. */
export const getBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.getBooking(Number(req.params.id));
  const isPrivileged = ['staff', 'owner', 'admin'].includes(req.user!.role);
  if (!isPrivileged && booking.customer_id !== req.user!.sub) {
    throw ApiError.forbidden();
  }
  res.json({ success: true, data: booking });
});

/** GET /bookings — staff/owner/admin list all (paginated + status filter). */
export const listBookings = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const status = typeof req.query.status === 'string' ? req.query.status : null;
  const items = await query(
    `SELECT b.*, u.name AS guest_name, h.hotel_name
     FROM bookings b
     JOIN users u ON u.id = b.customer_id
     JOIN hotels h ON h.id = b.hotel_id
     WHERE ($1::booking_status IS NULL OR b.booking_status = $1::booking_status)
     ORDER BY b.created_at DESC
     LIMIT $2 OFFSET $3`,
    [status, limit, (page - 1) * limit]
  );
  res.json({ success: true, data: { items, page, limit } });
});

/** PATCH /bookings/:id/status — staff check-in/check-out; admin/owner any valid transition. */
export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = req.body.status as string;
  if (req.user!.role === 'staff' && !['checked_in', 'checked_out', 'confirmed'].includes(status)) {
    throw ApiError.forbidden('Staff may only confirm, check in or check out bookings');
  }
  const booking = await bookingService.updateBookingStatus(Number(req.params.id), status);
  res.json({ success: true, data: booking });
});

/** POST /bookings/:id/cancel — customer cancels own booking (trigger auto-refunds). */
export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.getBooking(Number(req.params.id));
  if (req.user!.role === 'customer' && booking.customer_id !== req.user!.sub) {
    throw ApiError.forbidden();
  }
  const updated = await bookingService.updateBookingStatus(Number(req.params.id), 'cancelled');
  res.json({ success: true, data: updated, message: 'Booking cancelled and refund initiated' });
});
