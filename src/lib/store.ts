import { buildSeed } from '../data/seed';
import type {
  Booking, BookingStatus, Coupon, DB, Payment, PaymentMethod,
  Role, SearchFilters, User,
} from '../types';

const KEY = 'stayhub_db_v1';
let cache: DB | null = null;
const listeners = new Set<() => void>();

export function db(): DB {
  if (!cache) {
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? (JSON.parse(raw) as DB) : buildSeed();
    } catch {
      cache = buildSeed();
    }
    if (!localStorage.getItem(KEY)) persist();
  }
  return cache;
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* quota */ }
  listeners.forEach((l) => l());
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function resetDB() {
  cache = buildSeed();
  persist();
}

const nextId = () => ++db().seq;

/* ---------------- Auth (simulated JWT + refresh tokens) ---------------- */

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');

export function issueTokens(user: User) {
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const access = `${header}.${b64({ sub: user.id, role: user.role, exp: Date.now() + 15 * 60_000 })}.sig`;
  const refresh = `${header}.${b64({ sub: user.id, type: 'refresh', exp: Date.now() + 7 * 864e5 })}.sig`;
  return { access, refresh };
}

export function register(name: string, email: string, password: string, phone: string): User {
  const d = db();
  if (d.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }
  const user: User = {
    id: nextId(), name, email, password, phone,
    role: 'customer', verified: true, createdAt: new Date().toISOString(),
  };
  d.users.push(user);
  persist();
  return user;
}

export function login(email: string, password: string): User {
  const u = db().users.find((x) => x.email.toLowerCase() === email.toLowerCase());
  if (!u || u.password !== password) throw new Error('Invalid email or password.');
  return u;
}

export const getUser = (id: number) => db().users.find((u) => u.id === id) || null;

/* ---------------- Hotels & rooms ---------------- */

export function hotelMinPrice(hotelId: number): number {
  const prices = db().rooms.filter((r) => r.hotelId === hotelId && r.active).map((r) => r.price);
  return prices.length ? Math.min(...prices) : 0;
}

export function searchHotels(f: SearchFilters) {
  const d = db();
  let list = d.hotels.slice();
  if (f.q) {
    const q = f.q.toLowerCase();
    list = list.filter((h) =>
      [h.name, h.city, h.country, h.state].some((s) => s.toLowerCase().includes(q)));
  }
  if (f.city) list = list.filter((h) => h.city.toLowerCase() === f.city!.toLowerCase());
  if (f.minRating) list = list.filter((h) => h.rating >= f.minRating!);
  if (f.amenities?.length) {
    list = list.filter((h) => f.amenities!.every((a) => h.amenities.includes(a)));
  }
  if (f.roomType) {
    list = list.filter((h) => d.rooms.some((r) => r.hotelId === h.id && r.type === f.roomType && r.active));
  }
  if (f.minPrice != null) list = list.filter((h) => hotelMinPrice(h.id) >= f.minPrice!);
  if (f.maxPrice != null) list = list.filter((h) => hotelMinPrice(h.id) <= f.maxPrice!);

  switch (f.sort) {
    case 'price_asc': list.sort((a, b) => hotelMinPrice(a.id) - hotelMinPrice(b.id)); break;
    case 'price_desc': list.sort((a, b) => hotelMinPrice(b.id) - hotelMinPrice(a.id)); break;
    case 'rating': list.sort((a, b) => b.rating - a.rating); break;
    default: list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount);
  }

  const pageSize = 6;
  const page = f.page || 1;
  return {
    total: list.length,
    pages: Math.max(1, Math.ceil(list.length / pageSize)),
    page,
    items: list.slice((page - 1) * pageSize, page * pageSize),
  };
}

export const getHotel = (id: number) => db().hotels.find((h) => h.id === id) || null;
export const getRooms = (hotelId: number) => db().rooms.filter((r) => r.hotelId === hotelId && r.active);
export const allCities = () => [...new Set(db().hotels.map((h) => h.city))];
export const allAmenities = () => [...new Set(db().hotels.flatMap((h) => h.amenities))].sort();

/* ---------------- Availability ---------------- */

const ACTIVE: BookingStatus[] = ['pending', 'confirmed', 'checked_in'];

export function isRoomAvailable(roomId: number, checkIn: string, checkOut: string): boolean {
  return !db().bookings.some((b) =>
    ACTIVE.includes(b.status) &&
    b.roomIds.includes(roomId) &&
    checkIn < b.checkOut && checkOut > b.checkIn);
}

/* ---------------- Coupons ---------------- */

export function validateCoupon(code: string, userId: number): Coupon {
  const c = db().coupons.find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
  if (!c) throw new Error('Coupon code not found.');
  if (c.status !== 'active') throw new Error('This coupon is no longer active.');
  if (new Date(c.expiry) < new Date()) throw new Error('This coupon has expired.');
  if (c.firstBookingOnly && db().bookings.some((b) => b.customerId === userId && b.status !== 'cancelled')) {
    throw new Error('This coupon is valid for first bookings only.');
  }
  return c;
}

export function saveCoupon(data: Omit<Coupon, 'id'> & { id?: number }) {
  const d = db();
  if (data.id) {
    const i = d.coupons.findIndex((c) => c.id === data.id);
    if (i >= 0) d.coupons[i] = { ...d.coupons[i], ...data, id: data.id };
  } else {
    d.coupons.push({ ...data, id: nextId() });
  }
  persist();
}

export function deleteCoupon(id: number) {
  const d = db();
  d.coupons = d.coupons.filter((c) => c.id !== id);
  persist();
}

/* ---------------- Bookings & payments ---------------- */

export function quote(roomIds: number[], checkIn: string, checkOut: string, coupon?: Coupon | null) {
  const d = db();
  const nights = Math.max(1, Math.round((+new Date(checkOut) - +new Date(checkIn)) / 864e5));
  const rooms = d.rooms.filter((r) => roomIds.includes(r.id));
  const subtotal = rooms.reduce((s, r) => s + r.price, 0) * nights;
  const discount = coupon ? Math.round(subtotal * coupon.discountPct / 100) : 0;
  const taxes = Math.round((subtotal - discount) * 0.12);
  return { nights, subtotal, discount, taxes, total: subtotal - discount + taxes };
}

export function createBooking(opts: {
  customerId: number; hotelId: number; roomIds: number[];
  checkIn: string; checkOut: string; guests: number;
  couponCode: string | null; method: PaymentMethod;
}): { booking: Booking; payment: Payment } {
  const d = db();
  for (const rid of opts.roomIds) {
    if (!isRoomAvailable(rid, opts.checkIn, opts.checkOut)) {
      throw new Error('One of the selected rooms is no longer available for these dates.');
    }
  }
  const coupon = opts.couponCode ? validateCoupon(opts.couponCode, opts.customerId) : null;
  const q = quote(opts.roomIds, opts.checkIn, opts.checkOut, coupon);
  const id = nextId();
  const booking: Booking = {
    id, ref: `SH-${String(id).padStart(6, '0')}`,
    customerId: opts.customerId, hotelId: opts.hotelId, roomIds: opts.roomIds,
    checkIn: opts.checkIn, checkOut: opts.checkOut, guests: opts.guests,
    nights: q.nights, subtotal: q.subtotal, discount: q.discount,
    couponCode: coupon?.code || null, taxes: q.taxes, total: q.total,
    status: 'confirmed', createdAt: new Date().toISOString(),
  };
  const prefix: Record<PaymentMethod, string> = {
    stripe: 'pi_', razorpay: 'pay_', upi: 'upi_', card: 'txn_', netbanking: 'nb_',
  };
  const payment: Payment = {
    id: nextId(), bookingId: id, method: opts.method, amount: q.total,
    status: 'succeeded', txnId: prefix[opts.method] + Math.random().toString(36).slice(2, 12),
    paidAt: new Date().toISOString(),
  };
  d.bookings.push(booking);
  d.payments.push(payment);
  persist();
  return { booking, payment };
}

export function cancelBooking(bookingId: number) {
  const d = db();
  const b = d.bookings.find((x) => x.id === bookingId);
  if (!b) throw new Error('Booking not found.');
  if (!ACTIVE.includes(b.status)) throw new Error('This booking cannot be cancelled.');
  b.status = 'cancelled';
  const p = d.payments.find((x) => x.bookingId === bookingId && x.status === 'succeeded');
  if (p) p.status = 'refunded';
  persist();
}

export function setBookingStatus(bookingId: number, status: BookingStatus) {
  const b = db().bookings.find((x) => x.id === bookingId);
  if (b) { b.status = status; persist(); }
}

export const bookingsForUser = (userId: number) =>
  db().bookings.filter((b) => b.customerId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const paymentForBooking = (bookingId: number) =>
  db().payments.find((p) => p.bookingId === bookingId) || null;

/* ---------------- Reviews ---------------- */

function recomputeRating(hotelId: number) {
  const d = db();
  const h = d.hotels.find((x) => x.id === hotelId);
  if (!h) return;
  const rs = d.reviews.filter((r) => r.hotelId === hotelId);
  h.reviewCount = rs.length;
  h.rating = rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : 0;
}

export function upsertReview(user: User, hotelId: number, rating: number, text: string) {
  const d = db();
  const verified = d.bookings.some((b) =>
    b.customerId === user.id && b.hotelId === hotelId && b.status === 'checked_out');
  const existing = d.reviews.find((r) => r.customerId === user.id && r.hotelId === hotelId);
  if (existing) {
    existing.rating = rating; existing.text = text;
  } else {
    d.reviews.push({
      id: nextId(), customerId: user.id, customerName: user.name, hotelId,
      rating, text, verified, createdAt: new Date().toISOString(),
    });
  }
  recomputeRating(hotelId);
  persist();
}

export function deleteReview(id: number) {
  const d = db();
  const r = d.reviews.find((x) => x.id === id);
  d.reviews = d.reviews.filter((x) => x.id !== id);
  if (r) recomputeRating(r.hotelId);
  persist();
}

/* ---------------- Admin ---------------- */

export function updateUserRole(userId: number, role: Role) {
  const u = db().users.find((x) => x.id === userId);
  if (u) { u.role = role; persist(); }
}

export function deleteUser(userId: number) {
  const d = db();
  d.users = d.users.filter((u) => u.id !== userId);
  persist();
}

export function dashboardStats() {
  const d = db();
  const paid = d.payments.filter((p) => p.status === 'succeeded');
  const revenue = paid.reduce((s, p) => s + p.amount, 0);
  const totalRooms = d.rooms.filter((r) => r.active).length;
  const today = new Date().toISOString().slice(0, 10);
  const occupied = new Set(
    d.bookings
      .filter((b) => ACTIVE.includes(b.status) && b.checkIn <= today && b.checkOut > today)
      .flatMap((b) => b.roomIds)
  ).size;

  const months: { label: string; revenue: number; bookings: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(); dt.setMonth(dt.getMonth() - i);
    const key = dt.toISOString().slice(0, 7);
    const label = dt.toLocaleString('en', { month: 'short' });
    const monthBookings = d.bookings.filter((b) => b.createdAt.slice(0, 7) === key && b.status !== 'cancelled');
    months.push({
      label,
      bookings: monthBookings.length,
      revenue: monthBookings.reduce((s, b) => s + b.total, 0),
    });
  }

  return {
    hotels: d.hotels.length,
    rooms: totalRooms,
    customers: d.users.filter((u) => u.role === 'customer').length,
    bookings: d.bookings.length,
    revenue,
    occupancy: totalRooms ? Math.round((occupied / totalRooms) * 100) : 0,
    months,
  };
}

export function exportCSV(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const fmt = (n: number) => '$' + n.toLocaleString('en-US');
export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Pending', confirmed: 'Confirmed', checked_in: 'Checked In',
  checked_out: 'Checked Out', cancelled: 'Cancelled',
};
