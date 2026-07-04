export type Role = 'customer' | 'owner' | 'staff' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  verified: boolean;
  createdAt: string;
}

export interface Hotel {
  id: number;
  ownerId: number;
  name: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  rating: number; // computed average
  reviewCount: number;
  images: string[];
  amenities: string[];
  featured: boolean;
  createdAt: string;
}

export type RoomType = 'Standard' | 'Deluxe' | 'Suite' | 'Executive';

export interface Room {
  id: number;
  hotelId: number;
  roomNumber: string;
  type: RoomType;
  capacity: number;
  price: number;
  active: boolean;
}

export type BookingStatus = 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';

export interface Booking {
  id: number;
  ref: string;
  customerId: number;
  hotelId: number;
  roomIds: number[];
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  subtotal: number;
  discount: number;
  couponCode: string | null;
  taxes: number;
  total: number;
  status: BookingStatus;
  createdAt: string;
}

export type PaymentMethod = 'stripe' | 'razorpay' | 'upi' | 'card' | 'netbanking';

export interface Payment {
  id: number;
  bookingId: number;
  method: PaymentMethod;
  amount: number;
  status: 'succeeded' | 'refunded' | 'pending';
  txnId: string;
  paidAt: string;
}

export interface Review {
  id: number;
  customerId: number;
  customerName: string;
  hotelId: number;
  rating: number;
  text: string;
  verified: boolean;
  createdAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  discountPct: number;
  expiry: string;
  status: 'active' | 'inactive';
  description: string;
  firstBookingOnly: boolean;
}

export interface DB {
  users: User[];
  hotels: Hotel[];
  rooms: Room[];
  bookings: Booking[];
  payments: Payment[];
  reviews: Review[];
  coupons: Coupon[];
  seq: number;
}

export interface SearchFilters {
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  amenities?: string[];
  roomType?: string;
  sort?: 'popular' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
}
