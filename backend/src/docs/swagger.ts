/** Minimal OpenAPI 3 spec served at /api/docs. Extend per-endpoint as needed. */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'StayHub Hotel Booking API',
    version: '1.0.0',
    description:
      'REST API for the StayHub hotel booking platform. Authenticate via POST /auth/login, ' +
      'then send `Authorization: Bearer <accessToken>`. Refresh with POST /auth/refresh.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register a new customer', security: [] } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Login, returns access + refresh tokens', security: [] } },
    '/auth/refresh': { post: { tags: ['Auth'], summary: 'Rotate refresh token, get new pair', security: [] } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Revoke refresh token', security: [] } },
    '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Request password reset email', security: [] } },
    '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password with token', security: [] } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Current token payload' } },

    '/hotels': { get: { tags: ['Hotels'], summary: 'Search hotels (q, city, minPrice, maxPrice, minRating, page, limit)', security: [] } },
    '/hotels/featured': { get: { tags: ['Hotels'], summary: 'Featured hotels', security: [] } },
    '/hotels/destinations': { get: { tags: ['Hotels'], summary: 'Popular destinations', security: [] } },
    '/hotels/{id}': { get: { tags: ['Hotels'], summary: 'Hotel details with rooms, images, amenities, reviews', security: [] } },
    '/hotels/{id}/availability': { get: { tags: ['Hotels'], summary: 'Available rooms for checkIn/checkOut', security: [] } },

    '/bookings': {
      post: { tags: ['Bookings'], summary: 'Create booking (atomic, race-safe, coupon-aware)' },
      get: { tags: ['Bookings'], summary: 'List all bookings (staff/owner/admin)' },
    },
    '/bookings/my': { get: { tags: ['Bookings'], summary: 'My booking history' } },
    '/bookings/{id}': { get: { tags: ['Bookings'], summary: 'Booking details' } },
    '/bookings/{id}/status': { patch: { tags: ['Bookings'], summary: 'Transition status (confirm / check in / check out)' } },
    '/bookings/{id}/cancel': { post: { tags: ['Bookings'], summary: 'Cancel booking (auto-refund via trigger)' } },

    '/payments': {
      post: { tags: ['Payments'], summary: 'Initiate payment (stripe | razorpay | upi | card | netbanking)' },
      get: { tags: ['Payments'], summary: 'Payment ledger (owner/admin)' },
    },
    '/payments/my': { get: { tags: ['Payments'], summary: 'My payment history' } },
    '/payments/{bookingId}/refund': { post: { tags: ['Payments'], summary: 'Process refund (owner/admin)' } },
    '/payments/webhook/stripe': { post: { tags: ['Payments'], summary: 'Stripe webhook (raw body, signature verified)', security: [] } },

    '/reviews': { post: { tags: ['Reviews'], summary: 'Add or update my review (verified-stay aware)' } },
    '/reviews/hotel/{hotelId}': { get: { tags: ['Reviews'], summary: 'Reviews for a hotel', security: [] } },
    '/reviews/{id}': { delete: { tags: ['Reviews'], summary: 'Delete review (author or admin)' } },

    '/coupons': {
      get: { tags: ['Coupons'], summary: 'Active public offers', security: [] },
      post: { tags: ['Coupons'], summary: 'Create coupon (admin)' },
    },
    '/coupons/validate/{code}': { get: { tags: ['Coupons'], summary: 'Validate coupon for current user' } },
    '/coupons/all': { get: { tags: ['Coupons'], summary: 'All coupons (admin)' } },
    '/coupons/{id}': {
      put: { tags: ['Coupons'], summary: 'Update coupon (admin)' },
      delete: { tags: ['Coupons'], summary: 'Delete coupon (admin)' },
    },

    '/dashboard/stats': { get: { tags: ['Dashboard'], summary: 'KPIs + 6-month revenue (staff/owner/admin)' } },
    '/dashboard/occupancy': { get: { tags: ['Dashboard'], summary: 'Per-hotel occupancy today' } },
    '/users': { get: { tags: ['Admin'], summary: 'List users (admin)' } },
    '/users/{id}/role': { patch: { tags: ['Admin'], summary: 'Change user role (admin)' } },
    '/users/{id}': { delete: { tags: ['Admin'], summary: 'Delete user (admin)' } },
    '/staff': {
      get: { tags: ['Staff'], summary: 'List staff assignments' },
      post: { tags: ['Staff'], summary: 'Assign staff to hotel with permissions' },
    },
    '/reports/{type}': { get: { tags: ['Reports'], summary: 'revenue | bookings | customers | hotels | occupancy — ?format=json|csv' } },
  },
} as const;
