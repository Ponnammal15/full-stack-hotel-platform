import Stripe from 'stripe';
import { query, queryOne } from '../config/db';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import type { BookingRow } from './booking.service';

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

/**
 * Creates a payment for a booking.
 * - stripe            → Stripe PaymentIntent (client confirms with the publishable key)
 * - razorpay          → Razorpay Order via REST (client opens Razorpay Checkout)
 * - upi/card/netbanking → routed through Razorpay in production; recorded directly here
 */
export async function initiatePayment(bookingId: number, method: string, customerId: number) {
  const booking = await queryOne<BookingRow>(
    `SELECT * FROM bookings WHERE id = $1 AND customer_id = $2`,
    [bookingId, customerId]
  );
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.booking_status === 'cancelled') throw ApiError.conflict('Booking is cancelled');

  const existing = await queryOne(
    `SELECT id FROM payments WHERE booking_id = $1 AND payment_status = 'succeeded'`,
    [bookingId]
  );
  if (existing) throw ApiError.conflict('Booking is already paid');

  const amount = Math.round(Number(booking.total_amount) * 100); // smallest currency unit

  if (method === 'stripe') {
    if (!stripe) throw ApiError.badRequest('Stripe is not configured (STRIPE_SECRET_KEY)');
    const intent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      metadata: { bookingId: String(bookingId) },
      automatic_payment_methods: { enabled: true },
    });
    await recordPayment(bookingId, 'stripe', booking.total_amount, 'pending', intent.id);
    return { provider: 'stripe', clientSecret: intent.client_secret, paymentIntentId: intent.id };
  }

  if (method === 'razorpay') {
    if (!env.razorpayKeyId) throw ApiError.badRequest('Razorpay is not configured (RAZORPAY_KEY_ID)');
    const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: booking.reference,
        notes: { bookingId: String(bookingId) },
      }),
    });
    if (!res.ok) throw ApiError.badRequest('Razorpay order creation failed', await res.text());
    const order = (await res.json()) as { id: string };
    await recordPayment(bookingId, 'razorpay', booking.total_amount, 'pending', order.id);
    return { provider: 'razorpay', orderId: order.id, keyId: env.razorpayKeyId };
  }

  // upi / card / netbanking (direct capture path for the demo)
  const txnId = `${method}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const payment = await recordPayment(bookingId, method, booking.total_amount, 'succeeded', txnId);
  await query(`UPDATE bookings SET booking_status = 'confirmed' WHERE id = $1 AND booking_status = 'pending'`, [bookingId]);
  return { provider: method, payment };
}

async function recordPayment(
  bookingId: number, method: string, amount: string, status: string, txnId: string
) {
  return queryOne(
    `INSERT INTO payments (booking_id, payment_method, amount, payment_status, transaction_id, paid_at)
     VALUES ($1, $2, $3, $4, $5, CASE WHEN $4 = 'succeeded' THEN now() END)
     ON CONFLICT (transaction_id) DO UPDATE SET payment_status = EXCLUDED.payment_status
     RETURNING *`,
    [bookingId, method, amount, status, txnId]
  );
}

/** Stripe webhook: confirms payment server-side (source of truth). */
export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  if (!stripe || !env.stripeWebhookSecret) throw ApiError.badRequest('Webhook not configured');
  const event = stripe.webhooks.constructEvent(rawBody, signature, env.stripeWebhookSecret);

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const bookingId = Number(intent.metadata.bookingId);
    await query(
      `UPDATE payments SET payment_status = 'succeeded', paid_at = now() WHERE transaction_id = $1`,
      [intent.id]
    );
    await query(
      `UPDATE bookings SET booking_status = 'confirmed' WHERE id = $1 AND booking_status = 'pending'`,
      [bookingId]
    );
  }
  return { received: true };
}

export async function refundPayment(bookingId: number) {
  const payment = await queryOne<{ id: number; payment_method: string; transaction_id: string }>(
    `SELECT id, payment_method, transaction_id FROM payments
     WHERE booking_id = $1 AND payment_status = 'succeeded'`,
    [bookingId]
  );
  if (!payment) throw ApiError.notFound('No successful payment found for this booking');

  if (payment.payment_method === 'stripe' && stripe) {
    await stripe.refunds.create({ payment_intent: payment.transaction_id });
  }
  // Razorpay refunds: POST /v1/payments/:id/refund — analogous REST call.

  await query(`UPDATE payments SET payment_status = 'refunded' WHERE id = $1`, [payment.id]);
  return queryOne('SELECT * FROM payments WHERE id = $1', [payment.id]);
}
