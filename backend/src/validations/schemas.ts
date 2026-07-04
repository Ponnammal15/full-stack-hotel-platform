import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
  phone: z.string().trim().min(7).max(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(20) });

export const forgotPasswordSchema = z.object({ email: z.string().trim().email().toLowerCase() });

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8).max(72),
});

export const hotelSearchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  roomType: z.enum(['Standard', 'Deluxe', 'Suite', 'Executive']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(12),
});

export const availabilitySchema = z.object({
  checkIn: isoDate,
  checkOut: isoDate,
});

export const createBookingSchema = z
  .object({
    hotelId: z.coerce.number().int().positive(),
    roomIds: z.array(z.coerce.number().int().positive()).min(1).max(5),
    checkIn: isoDate,
    checkOut: isoDate,
    guests: z.coerce.number().int().min(1).max(12),
    couponCode: z.string().trim().toUpperCase().max(30).optional().nullable(),
  })
  .refine((b) => b.checkOut > b.checkIn, { message: 'checkOut must be after checkIn' });

export const bookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']),
});

export const createPaymentSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  method: z.enum(['stripe', 'razorpay', 'upi', 'card', 'netbanking']),
});

export const reviewSchema = z.object({
  hotelId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  reviewText: z.string().trim().min(3).max(2000),
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(30),
  discountPercentage: z.coerce.number().min(1).max(90),
  expiryDate: isoDate,
  status: z.enum(['active', 'inactive']).default('active'),
  description: z.string().trim().max(300).optional(),
  firstBookingOnly: z.coerce.boolean().default(false),
});

export const updateRoleSchema = z.object({
  role: z.enum(['customer', 'owner', 'staff', 'admin']),
});

export const staffSchema = z.object({
  userId: z.coerce.number().int().positive(),
  hotelId: z.coerce.number().int().positive(),
  designation: z.string().trim().max(80).optional(),
  permissions: z.record(z.string(), z.boolean()).optional(),
});
