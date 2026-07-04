import type { Request, Response } from 'express';
import * as paymentService from '../services/payment.service';
import { asyncHandler } from '../utils/asyncHandler';
import { query } from '../config/db';

/** POST /payments — initiate a payment for a booking. */
export const createPayment = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentService.initiatePayment(
    req.body.bookingId,
    req.body.method,
    req.user!.sub
  );
  res.status(201).json({ success: true, data: result });
});

/** POST /payments/webhook/stripe — raw-body verified webhook. */
export const stripeWebhook = asyncHandler(async (req: Request, res: Response) => {
  const result = await paymentService.handleStripeWebhook(
    req.body as Buffer,
    req.headers['stripe-signature'] as string
  );
  res.json(result);
});

/** POST /payments/:bookingId/refund — admin/owner refund processing. */
export const refund = asyncHandler(async (req: Request, res: Response) => {
  const payment = await paymentService.refundPayment(Number(req.params.bookingId));
  res.json({ success: true, data: payment });
});

/** GET /payments/my — payment history for the signed-in user. */
export const myPayments = asyncHandler(async (req: Request, res: Response) => {
  const items = await query(
    `SELECT p.*, b.reference AS booking_reference
     FROM payments p JOIN bookings b ON b.id = p.booking_id
     WHERE b.customer_id = $1 ORDER BY p.paid_at DESC NULLS LAST`,
    [req.user!.sub]
  );
  res.json({ success: true, data: items });
});

/** GET /payments — admin ledger. */
export const listPayments = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const items = await query(
    `SELECT p.*, b.reference AS booking_reference, u.name AS guest_name
     FROM payments p
     JOIN bookings b ON b.id = p.booking_id
     JOIN users u ON u.id = b.customer_id
     ORDER BY p.id DESC LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit]
  );
  res.json({ success: true, data: { items, page, limit } });
});
