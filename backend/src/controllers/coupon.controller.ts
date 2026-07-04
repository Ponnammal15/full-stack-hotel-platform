import type { Request, Response } from 'express';
import { query, queryOne } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

/** GET /coupons — public list of active, unexpired offers. */
export const activeCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const items = await query(
    `SELECT code, discount_percentage, expiry_date, description, first_booking_only
     FROM coupons WHERE status = 'active' AND expiry_date >= CURRENT_DATE
     ORDER BY discount_percentage DESC`
  );
  res.json({ success: true, data: items });
});

/** GET /coupons/validate/:code — pre-checkout validation for the signed-in user. */
export const validateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await queryOne<{ first_booking_only: boolean }>(
    `SELECT * FROM coupons
     WHERE code = upper($1) AND status = 'active' AND expiry_date >= CURRENT_DATE`,
    [req.params.code]
  );
  if (!coupon) throw ApiError.notFound('Coupon not found, inactive or expired');

  if (coupon.first_booking_only) {
    const prior = await queryOne(
      `SELECT 1 FROM bookings WHERE customer_id = $1 AND booking_status <> 'cancelled' LIMIT 1`,
      [req.user!.sub]
    );
    if (prior) throw ApiError.conflict('This coupon is valid for first bookings only');
  }
  res.json({ success: true, data: coupon });
});

/** Admin CRUD */
export const listCoupons = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await query('SELECT * FROM coupons ORDER BY id') });
});

export const createCoupon = asyncHandler(async (req: Request, res: Response) => {
  const b = req.body;
  const coupon = await queryOne(
    `INSERT INTO coupons (code, discount_percentage, expiry_date, status, description, first_booking_only)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [b.code, b.discountPercentage, b.expiryDate, b.status, b.description ?? null, b.firstBookingOnly]
  );
  res.status(201).json({ success: true, data: coupon });
});

export const updateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const b = req.body;
  const coupon = await queryOne(
    `UPDATE coupons SET code = $1, discount_percentage = $2, expiry_date = $3,
            status = $4, description = $5, first_booking_only = $6
     WHERE id = $7 RETURNING *`,
    [b.code, b.discountPercentage, b.expiryDate, b.status, b.description ?? null,
     b.firstBookingOnly, Number(req.params.id)]
  );
  if (!coupon) throw ApiError.notFound('Coupon not found');
  res.json({ success: true, data: coupon });
});

export const deleteCoupon = asyncHandler(async (req: Request, res: Response) => {
  await query('DELETE FROM coupons WHERE id = $1', [Number(req.params.id)]);
  res.json({ success: true, message: 'Coupon deleted' });
});
