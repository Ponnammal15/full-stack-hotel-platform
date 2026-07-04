import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/auth.controller';
import * as hotels from '../controllers/hotel.controller';
import * as bookings from '../controllers/booking.controller';
import * as payments from '../controllers/payment.controller';
import * as reviews from '../controllers/review.controller';
import * as coupons from '../controllers/coupon.controller';
import * as admin from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  registerSchema, loginSchema, refreshSchema, forgotPasswordSchema, resetPasswordSchema,
  createBookingSchema, bookingStatusSchema, createPaymentSchema,
  reviewSchema, couponSchema, updateRoleSchema, staffSchema,
} from '../validations/schemas';

export const router = Router();

/* ---- Auth (tighter rate limit against brute force) ---- */
const authLimiter = rateLimit({ windowMs: 15 * 60_000, max: 20, standardHeaders: true });
const a = Router();
a.post('/register', authLimiter, validate(registerSchema), auth.register);
a.post('/login', authLimiter, validate(loginSchema), auth.login);
a.post('/refresh', validate(refreshSchema), auth.refresh);
a.post('/logout', validate(refreshSchema), auth.logout);
a.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
a.post('/reset-password', authLimiter, validate(resetPasswordSchema), auth.resetPassword);
a.get('/me', authenticate, auth.me);
router.use('/auth', a);

/* ---- Hotels (public) ---- */
const h = Router();
h.get('/', hotels.searchHotels);
h.get('/featured', hotels.featuredHotels);
h.get('/destinations', hotels.destinations);
h.get('/:id', hotels.getHotel);
h.get('/:id/availability', hotels.roomAvailability);
router.use('/hotels', h);

/* ---- Bookings ---- */
const b = Router();
b.post('/', authenticate, validate(createBookingSchema), bookings.createBooking);
b.get('/my', authenticate, bookings.myBookings);
b.get('/', authenticate, authorize('staff', 'owner', 'admin'), bookings.listBookings);
b.get('/:id', authenticate, bookings.getBooking);
b.patch('/:id/status', authenticate, authorize('staff', 'owner', 'admin'),
  validate(bookingStatusSchema), bookings.updateStatus);
b.post('/:id/cancel', authenticate, bookings.cancelBooking);
router.use('/bookings', b);

/* ---- Payments ---- */
const p = Router();
p.post('/', authenticate, validate(createPaymentSchema), payments.createPayment);
p.get('/my', authenticate, payments.myPayments);
p.get('/', authenticate, authorize('owner', 'admin'), payments.listPayments);
p.post('/:bookingId/refund', authenticate, authorize('owner', 'admin'), payments.refund);
// note: /payments/webhook/stripe is mounted in app.ts BEFORE json parsing (raw body needed)
router.use('/payments', p);

/* ---- Reviews ---- */
const r = Router();
r.get('/hotel/:hotelId', reviews.hotelReviews);
r.post('/', authenticate, authorize('customer'), validate(reviewSchema), reviews.upsertReview);
r.delete('/:id', authenticate, reviews.deleteReview);
router.use('/reviews', r);

/* ---- Coupons ---- */
const c = Router();
c.get('/', coupons.activeCoupons);
c.get('/validate/:code', authenticate, coupons.validateCoupon);
c.get('/all', authenticate, authorize('admin'), coupons.listCoupons);
c.post('/', authenticate, authorize('admin'), validate(couponSchema), coupons.createCoupon);
c.put('/:id', authenticate, authorize('admin'), validate(couponSchema), coupons.updateCoupon);
c.delete('/:id', authenticate, authorize('admin'), coupons.deleteCoupon);
router.use('/coupons', c);

/* ---- Admin: dashboard, users, staff, reports ---- */
const d = Router();
d.get('/stats', authenticate, authorize('staff', 'owner', 'admin'), admin.dashboardStats);
d.get('/occupancy', authenticate, authorize('owner', 'admin'), admin.occupancy);
router.use('/dashboard', d);

const u = Router();
u.get('/', authenticate, authorize('admin'), admin.listUsers);
u.patch('/:id/role', authenticate, authorize('admin'), validate(updateRoleSchema), admin.updateUserRole);
u.delete('/:id', authenticate, authorize('admin'), admin.deleteUser);
router.use('/users', u);

const s = Router();
s.get('/', authenticate, authorize('owner', 'admin'), admin.listStaff);
s.post('/', authenticate, authorize('owner', 'admin'), validate(staffSchema), admin.assignStaff);
router.use('/staff', s);

const rep = Router();
rep.get('/:type', authenticate, authorize('owner', 'admin'), admin.report);
router.use('/reports', rep);
